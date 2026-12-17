param(
    [string]$PhoneHost,
    [ValidateRange(1024, 65535)][int]$ApiPort = 3005,
    [ValidateRange(1024, 65535)][int]$WebPort = 5173,
    [ValidateRange(1024, 65535)][int]$MetroPort = 8081
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$hostName = '127.0.0.1'
$bind = '127.0.0.1'
$expoHost = 'localhost'
if ($PhoneHost) {
    if ($PhoneHost -notin (Get-NetIPAddress -AddressFamily IPv4 | Select-Object -ExpandProperty IPAddress)) {
        throw 'PhoneHost debe ser una dirección IPv4 de este equipo.'
    }
    $hostName = $PhoneHost
    $bind = '0.0.0.0'
    $expoHost = 'lan'
}

if (@($ApiPort, $WebPort, $MetroPort | Select-Object -Unique).Count -ne 3) {
    throw 'Usa puertos distintos para la API, la web y Metro.'
}
foreach ($port in @($ApiPort, $WebPort, $MetroPort)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "El puerto $port está ocupado. Indica otro puerto para HALO."
    }
}

$node = (Get-Command node.exe -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$mobile = Join-Path $root 'mobile'
foreach ($project in @($backend, $frontend, $mobile)) {
    if (-not (Test-Path (Join-Path $project 'node_modules'))) {
        & $npm --prefix $project ci
        if ($LASTEXITCODE -ne 0) { throw "Falló la instalación en $project" }
    }
}

$env:HALO_LOCAL = '1'
$env:HALO_BIND_HOST = $bind
$env:PORT = "$ApiPort"
$env:NODE_ENV = 'development'
$env:LOCALSTACK_ENDPOINT = 'http://127.0.0.1:4566'
$env:AWS_ENDPOINT_URL = $env:LOCALSTACK_ENDPOINT
$env:AWS_ENDPOINT_URL_S3 = "http://${hostName}:4566"
$env:AWS_REGION = 'us-east-1'
$env:AWS_ACCESS_KEY_ID = 'test'
$env:AWS_SECRET_ACCESS_KEY = 'test'
Remove-Item Env:AWS_SESSION_TOKEN -ErrorAction SilentlyContinue
$env:DYNAMODB_ENDPOINT = $env:LOCALSTACK_ENDPOINT
$env:DYNAMODB_TABLE_USERS = 'UrbanShield-Users'
$env:DYNAMODB_TABLE_REPORTS = 'UrbanShield-Reports'
$env:DYNAMODB_TABLE_NOTIFICATIONS = 'UrbanShield-Notifications'
$env:DYNAMODB_TABLE_ACTIVITY_LOGS = 'UrbanShield-ActivityLogs'
$env:DYNAMODB_TABLE_SUPPORT_MESSAGES = 'UrbanShield-SupportMessages'
$env:DYNAMODB_TABLE_WEBSOCKET_CONNECTIONS = 'UrbanShield-WebSocketConnections'
$env:DYNAMODB_TABLE_CHAT_SESSIONS = 'UrbanShield-ChatSessions'
$env:DYNAMODB_TABLE_CHAT_FAQS = 'UrbanShield-ChatFaqs'
$env:S3_BUCKET_NAME = 'urbanshield-uploads-dev-local'
$env:S3_PROFILE_BUCKET_NAME = 'urbanshield-profile-photos-dev-local'
$env:USE_IN_MEMORY_STORE = 'false'
$env:USE_COGNITO = 'false'
$env:JWT_ACCESS_SECRET = [guid]::NewGuid().ToString('N')
$env:JWT_REFRESH_SECRET = [guid]::NewGuid().ToString('N')
$env:GEMINI_API_KEY = 'PLACEHOLDER_KEY'
if (-not $env:EMAIL_USER) { $env:EMAIL_USER = 'local@example.invalid' }
$env:SNS_TOPIC_EMERGENCY_ALERTS = ''
$env:ALLOW_WEBSOCKET_DEMO = 'false'
$env:FRONTEND_URL = "http://${hostName}:$WebPort"
$env:CORS_ORIGIN = "$env:FRONTEND_URL,http://localhost:$WebPort,http://127.0.0.1:$WebPort,http://${hostName}:$ApiPort"
$env:VITE_API_URL = "http://${hostName}:$ApiPort/api"
$env:VITE_WS_URL = "ws://${hostName}:$ApiPort/ws"
$env:VITE_HALO_LOCAL = '1'
$env:VITE_AWS_LOCATION_API_KEY = 'YOUR_AWS_LOCATION_API_KEY'
$env:EXPO_PUBLIC_API_URL = $env:VITE_API_URL
$env:EXPO_PUBLIC_WS_URL = $env:VITE_WS_URL
$env:EXPO_PUBLIC_HALO_LOCAL = '1'
$env:CI = '1'
$env:EXPO_NO_TELEMETRY = '1'
$env:EXPO_OFFLINE = '1'

& docker compose -f (Join-Path $root 'docker-compose.localstack.yml') up -d --wait
if ($LASTEXITCODE -ne 0) { throw 'LocalStack no pudo iniciarse.' }
& $npm --prefix $backend run localstack:init
if ($LASTEXITCODE -ne 0) { throw 'Falló la preparación de datos locales.' }

$logs = Join-Path ([System.IO.Path]::GetTempPath()) ('halo-local-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $logs | Out-Null
function Start-HaloProcess([string]$name, [string]$directory, [string[]]$arguments) {
    Start-Process -FilePath $node -ArgumentList $arguments -WorkingDirectory $directory -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $logs "$name.log") -RedirectStandardError (Join-Path $logs "$name.error.log")
}

$api = Start-HaloProcess 'api' $backend @('src/localServer.js')
$web = Start-HaloProcess 'web' $frontend @('node_modules/vite/bin/vite.js', '--host', $bind, '--port', "$WebPort", '--strictPort')
$metro = Start-HaloProcess 'metro' $mobile @('node_modules/expo/bin/cli', 'start', '--host', $expoHost, '--port', "$MetroPort")
$services = @(
    @{ Process = $api; Name = 'api'; Url = "$env:VITE_API_URL/health" },
    @{ Process = $web; Name = 'web'; Url = $env:FRONTEND_URL },
    @{ Process = $metro; Name = 'metro'; Url = "http://${hostName}:$MetroPort/status" }
)
try {
    foreach ($service in $services) {
        $ready = $false
        for ($attempt = 0; $attempt -lt 30 -and -not $service.Process.HasExited; $attempt++) {
            try {
                $ready = (Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200
                if ($ready) { break }
            } catch {
                Start-Sleep -Milliseconds 500
            }
        }
        if (-not $ready) { throw "Falló el inicio de $($service.Name). Revisa $logs." }
    }
} catch {
    $services.Process | Where-Object { -not $_.HasExited } | Stop-Process -ErrorAction SilentlyContinue
    throw
}
[pscustomobject]@{
    Web = $env:FRONTEND_URL
    API = $env:VITE_API_URL
    WebSocket = $env:VITE_WS_URL
    Metro = "http://${hostName}:$MetroPort"
    ApiPid = $api.Id
    WebPid = $web.Id
    MetroPid = $metro.Id
    Logs = $logs
}
