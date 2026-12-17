param(
    [switch]$Prepare,
    [string]$DockerContext = 'desktop-linux'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
Push-Location -LiteralPath $root
try {
    $endpoint = docker context inspect $DockerContext --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -or $endpoint -notmatch '^(npipe:////\./pipe/[A-Za-z0-9_-]+|unix:///[A-Za-z0-9_./-]+)$') {
        throw 'Choose a local Docker context.'
    }
    if ($Prepare -or !(Test-Path -LiteralPath 'node_modules/.package-lock.json')) {
        npm.cmd ci
        if ($LASTEXITCODE) { throw 'npm ci failed.' }
    }
    docker --context $DockerContext compose up -d --wait mongo
    if ($LASTEXITCODE) { throw 'MongoDB could not start. Check Docker Desktop.' }
    npm.cmd run build
    if ($LASTEXITCODE) { throw 'Web build failed.' }
    npm.cmd start
    if ($LASTEXITCODE) { throw 'BlastRadius stopped with an error.' }
} finally {
    Pop-Location
}
