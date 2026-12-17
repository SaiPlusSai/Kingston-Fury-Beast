"""Deploy HALO from an authorized AWS named profile."""

import argparse
from datetime import datetime, timezone
from getpass import getpass
from importlib.util import find_spec
import json
import mimetypes
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from urllib.error import URLError
from urllib.request import urlopen
from uuid import NAMESPACE_URL, uuid5

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError


BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
STACK = "urbanshield-backend-production"
PARAMETER = "/halo/production/runtime"
CONFIG = Config(ignore_configured_endpoint_urls=True)


def run_node(program, arguments, cwd, env, **kwargs):
    executable = program + (".cmd" if os.name == "nt" and program != "node" else "")
    return subprocess.run([executable, *arguments], cwd=cwd, env=env, check=True, **kwargs)


def settings_for(ssm):
    try:
        result = ssm.get_parameter(Name=PARAMETER, WithDecryption=True)
    except ssm.exceptions.ParameterNotFound:
        settings = {key: secrets.token_urlsafe(48) for key in ("JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET")}
        for key in ("GEMINI_API_KEY", "EMAIL_USER", "EMAIL_PASS"):
            if os.environ.get(key):
                settings[key] = os.environ[key]
        try:
            ssm.put_parameter(Name=PARAMETER, Type="SecureString", Tier="Standard", Value=json.dumps(settings))
        except ssm.exceptions.ParameterAlreadyExists:
            pass
        result = ssm.get_parameter(Name=PARAMETER, WithDecryption=True)

    parameter = result["Parameter"]
    if parameter["Type"] != "SecureString":
        raise RuntimeError(f"{PARAMETER} debe ser un parámetro SecureString")
    settings = json.loads(parameter["Value"])
    for key in ("JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"):
        if not isinstance(settings.get(key), str) or len(settings[key]) < 32:
            raise RuntimeError(f"Configuración JWT inválida en {PARAMETER}")


def stage_backend(destination, env):
    destination.mkdir()
    for name in ("package.json", "package-lock.json", "serverless.yml"):
        shutil.copy2(BACKEND / name, destination)
    for name in ("src", "data"):
        shutil.copytree(BACKEND / name, destination / name)
    run_node("npm", ["ci", "--omit=dev"], destination, env)


def build_web(destination, api_url, ws_url, env):
    frontend = ROOT / "frontend"
    if not (frontend / "node_modules" / "vite").is_dir():
        run_node("npm", ["ci"], frontend, env)
    build_env = {**env, "VITE_API_URL": api_url, "VITE_WS_URL": ws_url}
    run_node("npm", ["run", "build", "--", "--outDir", str(destination)], frontend, build_env)


def publish_web(directory, s3, bucket):
    for path in sorted(directory.rglob("*"), key=lambda item: item.name == "index.html"):
        if path.is_file():
            key = path.relative_to(directory).as_posix()
            immutable = key.startswith("assets/")
            s3.put_object(
                Bucket=bucket,
                Key=key,
                Body=path.read_bytes(),
                ContentType=mimetypes.guess_type(key)[0] or "application/octet-stream",
                CacheControl="public,max-age=31536000,immutable" if immutable else "no-cache",
            )


def seed_faqs(table):
    now = datetime.now(timezone.utc).isoformat()
    for faq in json.loads((BACKEND / "data/faqs_seed.json").read_text(encoding="utf-8")):
        try:
            table.put_item(
                Item={**faq, "createdAt": now, "updatedAt": now},
                ConditionExpression="attribute_not_exists(faqId)",
            )
        except ClientError as error:
            if error.response["Error"]["Code"] != "ConditionalCheckFailedException":
                raise


def admin_account(table, email, staging, env):
    email = email.strip().lower()
    if len(email.split("@")) != 2 or any(not part for part in email.split("@")):
        raise RuntimeError("El correo del administrador es inválido")
    result = table.query(
        IndexName="GSI_Email",
        KeyConditionExpression="email = :email",
        ExpressionAttributeValues={":email": email},
    )
    if result["Items"]:
        if len(result["Items"]) != 1 or result["Items"][0]["role"] != "admin":
            raise RuntimeError("El correo ya pertenece a una cuenta existente sin rol de administrador")
        return

    password = getpass("Contraseña inicial del administrador: ")
    if len(password) < 12 or len(password.encode("utf-8")) > 72:
        raise RuntimeError("La contraseña debe tener al menos 12 caracteres y hasta 72 bytes")
    if password != getpass("Repite la contraseña: "):
        raise RuntimeError("Las contraseñas no coinciden")
    script = (
        "const fs = require('node:fs');"
        "const bcrypt = require('bcryptjs');"
        "process.stdout.write(bcrypt.hashSync(fs.readFileSync(0, 'utf8'), 12));"
    )
    hashed = run_node("node", ["-e", script], staging, env, input=password, text=True, capture_output=True)
    now = datetime.now(timezone.utc).isoformat()
    table.put_item(
        Item={
            "userId": "usr-" + uuid5(NAMESPACE_URL, f"halo-admin:{email}").hex,
            "email": email,
            "name": "Administrador",
            "role": "admin",
            "isActive": True,
            "password": hashed.stdout,
            "trustScore": 50,
            "createdAt": now,
            "updatedAt": now,
        },
        ConditionExpression="attribute_not_exists(userId)",
    )


def update_mobile_environment(api_url, ws_url):
    path = ROOT / "mobile/.env.local"
    values = {"EXPO_PUBLIC_API_URL": api_url, "EXPO_PUBLIC_WS_URL": ws_url}
    lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
    lines = [
        line for line in lines
        if line.partition("=")[0].strip().removeprefix("export ") not in values
    ]
    lines.extend(f"{key}={value}" for key, value in values.items())
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def check_http(url, check_body):
    for attempt in range(6):
        try:
            with urlopen(url, timeout=12) as response:
                if response.status == 200 and check_body(response.read()):
                    return
        except (URLError, TimeoutError, ValueError):
            pass
        if attempt < 5:
            time.sleep(5)
    raise RuntimeError(f"La comprobación HTTP aún falla en {url}")


def check_monitoring(cloudwatch, outputs):
    dashboard = outputs["OperationsDashboardName"]
    cloudwatch.get_dashboard(DashboardName=dashboard)
    alarms = outputs["OperationsAlarmNames"].split(",")
    result = cloudwatch.describe_alarms(AlarmNames=alarms)
    if {alarm["AlarmName"] for alarm in result["MetricAlarms"]} != set(alarms):
        raise RuntimeError("CloudWatch todavía no devuelve todas las alarmas de HALO")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", help="Perfil AWS autorizado para el proyecto")
    parser.add_argument("--region", default="us-east-1")
    parser.add_argument("--admin-email", help="Correo para crear el primer administrador por IAM")
    parser.add_argument("--validate-only", action="store_true", help="Empaqueta localmente sin contactar AWS")
    args = parser.parse_args()
    if not args.profile and not args.validate_only:
        parser.error("--profile es obligatorio para desplegar")
    if not args.region or any(ch not in "abcdefghijklmnopqrstuvwxyz0123456789-" for ch in args.region):
        parser.error("--region inválida")

    env = {
        key: value for key, value in os.environ.items()
        if not key.startswith(("AWS_ENDPOINT_URL", "AWS_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN"))
        and key not in {"JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "GEMINI_API_KEY", "EMAIL_USER", "EMAIL_PASS", "NODE_ENV"}
    }
    env.update(HALO_RUNTIME_PARAMETER=PARAMETER, USE_COGNITO="true", SLS_TELEMETRY_DISABLED="1")
    if not args.validate_only:
        if env.get("HALO_MANAGE_COGNITO") == "true":
            uses_default_email = env.get("HALO_COGNITO_DEFAULT_EMAIL") == "true"
            has_ses_identity = env.get("HALO_SES_IDENTITY_ARN") and env.get("HALO_SES_FROM_ADDRESS")
            if not uses_default_email and not has_ses_identity:
                parser.error("Configura el remitente de Cognito o la identidad SES antes de desplegar")
        elif not (env.get("COGNITO_USER_POOL_ID") and env.get("COGNITO_CLIENT_ID")):
            parser.error("Configura el pool administrado de Cognito o indica el pool y cliente existentes")
    if args.profile:
        env.update(AWS_PROFILE=args.profile, AWS_REGION=args.region)
    serverless = ["--yes", "serverless@3.40.0"]
    flags = ["--stage", "production", "--region", args.region]

    with TemporaryDirectory(prefix="halo-release-") as directory:
        work = Path(directory)
        staging = work / "backend"
        if args.validate_only:
            stage_backend(staging, env)
            package = work / "package"
            run_node("npx", [*serverless, "package", *flags, "--package", str(package)], staging, env)
            if find_spec("cfnlint"):
                template = package / "cloudformation-template-update-stack.json"
                subprocess.run(
                    [sys.executable, "-c", "from cfnlint.runner.cli import main; main()",
                     "--non-zero-exit-code", "error", "-t", str(template)],
                    check=True,
                )
            build_web(work / "web", "https://example.invalid/api", "wss://example.invalid/production", env)
            print("Paquete Serverless y build web verificados localmente.")
            return

        session = boto3.Session(profile_name=args.profile, region_name=args.region)
        caller = session.client("sts", config=CONFIG).get_caller_identity()
        print(f"Cuenta AWS {caller['Account']} · región {args.region} · stage production", flush=True)
        settings_for(session.client("ssm", config=CONFIG))
        stage_backend(staging, env)
        run_node("npx", [*serverless, "deploy", *flags, "--aws-profile", args.profile], staging, env)

        cf = session.client("cloudformation", config=CONFIG)
        stack = cf.describe_stacks(StackName=STACK)["Stacks"][0]
        outputs = {item["OutputKey"]: item["OutputValue"] for item in stack["Outputs"]}
        api_url = outputs["HttpApiUrl"].rstrip("/") + "/api"
        ws_url = outputs["ServiceEndpointWebsocket"]
        web_url = outputs["WebUrl"]
        dynamodb = session.resource("dynamodb", config=CONFIG)
        seed_faqs(dynamodb.Table(outputs["FaqTableName"]))
        if args.admin_email:
            admin_account(dynamodb.Table(outputs["UsersTableName"]), args.admin_email, staging, env)

        build_web(work / "web", api_url, ws_url, env)
        publish_web(work / "web", session.client("s3", config=CONFIG), outputs["WebBucketName"])
        cloudfront = session.client("cloudfront", config=CONFIG)
        cloudfront.create_invalidation(
            DistributionId=outputs["WebDistributionId"],
            InvalidationBatch={
                "Paths": {"Quantity": 1, "Items": ["/*"]},
                "CallerReference": secrets.token_hex(16),
            },
        )
        check_http(api_url + "/health", lambda body: json.loads(body).get("success") is True)
        check_http(web_url, lambda body: b'id="root"' in body)
        update_mobile_environment(api_url, ws_url)
        print(f"Web {web_url}\nAPI {api_url}\nWebSocket {ws_url}\nMóvil actualizado en mobile/.env.local")
        check_monitoring(session.client("cloudwatch", config=CONFIG), outputs)
        print("Dashboard y tres alarmas confirmados en CloudWatch.")


if __name__ == "__main__":
    try:
        main()
    except ClientError as error:
        raise SystemExit(f"AWS devolvió {error.response['Error']['Code']} durante {error.operation_name}") from None
    except (BotoCoreError, RuntimeError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error)) from None
