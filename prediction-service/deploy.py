"""Deploy the HALO forecast worker after building its Linux x86-64 image locally."""

import argparse
import base64
import json
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

REGION = "us-east-1"
PRODUCTION_STACK = "urbanshield-backend-production"
FORECAST_STACK = "halo-prediction-production"
REPOSITORY = "halo-prediction-model"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", required=True)
    parser.add_argument("--account", required=True, help="Expected AWS account for HALO production")
    parser.add_argument("--image", required=True, help="Local Docker image")
    args = parser.parse_args()

    session = boto3.Session(profile_name=args.profile, region_name=REGION)
    identity = session.client("sts", endpoint_url=f"https://sts.{REGION}.amazonaws.com").get_caller_identity()
    if identity["Account"] != args.account:
        parser.error("The selected AWS profile belongs to another account")
    cf = session.client("cloudformation")
    reports = cf.describe_stack_resource(StackName=PRODUCTION_STACK, LogicalResourceId="ReportsTable")
    table_name = reports["StackResourceDetail"]["PhysicalResourceId"]
    template = Path(__file__).with_name("template.yml").read_text(encoding="utf-8")
    cf.validate_template(TemplateBody=template)

    ecr = session.client("ecr")
    try:
        repository = ecr.describe_repositories(repositoryNames=[REPOSITORY])["repositories"][0]
    except ecr.exceptions.RepositoryNotFoundException:
        repository = ecr.create_repository(repositoryName=REPOSITORY, imageTagMutability="IMMUTABLE",
                                           imageScanningConfiguration={"scanOnPush": True})["repository"]
    metadata = subprocess.check_output(["docker", "image", "inspect", "--format", "{{.Id}} {{.Os}} {{.Architecture}}", args.image], text=True)
    local_digest, platform, architecture = metadata.split()
    if (platform, architecture) != ("linux", "amd64"):
        parser.error("The image must be built for linux/amd64")
    tag = local_digest.split(":", 1)[1][:24]
    try:
        image = ecr.describe_images(repositoryName=REPOSITORY, imageIds=[{"imageTag": tag}])["imageDetails"][0]
    except ecr.exceptions.ImageNotFoundException:
        auth = ecr.get_authorization_token()["authorizationData"][0]
        username, password = base64.b64decode(auth["authorizationToken"]).decode().split(":", 1)
        uri = f"{repository['repositoryUri']}:{tag}"
        with TemporaryDirectory(prefix="halo-ecr-") as docker_config:
            env = {**os.environ, "DOCKER_CONFIG": docker_config}
            registry = repository["repositoryUri"].split("/", 1)[0]
            subprocess.run(["docker", "login", "--username", username, "--password-stdin", registry], input=password, text=True, env=env, check=True)
            subprocess.run(["docker", "tag", args.image, uri], check=True)
            subprocess.run(["docker", "push", uri], env=env, check=True)
        image = ecr.describe_images(repositoryName=REPOSITORY, imageIds=[{"imageTag": tag}])["imageDetails"][0]
    image_uri = f"{repository['repositoryUri']}@{image['imageDigest']}"
    parameters = [{"ParameterKey": "ImageUri", "ParameterValue": image_uri},
                  {"ParameterKey": "ReportsTableName", "ParameterValue": table_name}]
    stack_options = dict(StackName=FORECAST_STACK, TemplateBody=template, Parameters=parameters,
                         Capabilities=["CAPABILITY_IAM"])
    try:
        cf.describe_stacks(StackName=FORECAST_STACK)
    except ClientError as error:
        if error.response["Error"]["Code"] != "ValidationError" or "does not exist" not in str(error):
            raise
        cf.create_stack(**stack_options, OnFailure="ROLLBACK")
        waiter = "stack_create_complete"
    else:
        try:
            cf.update_stack(**stack_options)
        except ClientError as error:
            if "No updates are to be performed" not in str(error):
                raise
            waiter = None
        else:
            waiter = "stack_update_complete"
    if waiter:
        print(f"Waiting for {FORECAST_STACK}: {waiter}", flush=True)
        cf.get_waiter(waiter).wait(StackName=FORECAST_STACK, WaiterConfig={"Delay": 10, "MaxAttempts": 90})

    outputs = {item["OutputKey"]: item["OutputValue"] for item in cf.describe_stacks(StackName=FORECAST_STACK)["Stacks"][0]["Outputs"]}
    worker = session.client("lambda", config=Config(read_timeout=620, retries={"max_attempts": 0}))
    response = worker.invoke(FunctionName=outputs["FunctionName"], Payload=b"{}")
    report = json.load(response["Payload"])
    if response.get("FunctionError"):
        raise RuntimeError(f"Initial prediction run failed: {report.get('errorMessage', 'unknown error')}")
    session.client("s3").head_object(Bucket=outputs["BucketName"], Key=f"forecasts/{report['forecast_date']}.json")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
