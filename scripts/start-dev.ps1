# Starts the dev stack: Postgres (docker), backend (new window), frontend (this window).
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

if (Get-Command docker -ErrorAction SilentlyContinue) {
    Push-Location $root; docker compose up -d db; Pop-Location
} else {
    Write-Host 'Docker not found - skipping DB. Make sure PostgreSQL is running on localhost:5433.'
}

Write-Host 'Starting backend in a new window...'
Start-Process powershell -WorkingDirectory (Join-Path $root 'backend') `
    -ArgumentList '-NoExit', '-Command', '.\mvnw.cmd spring-boot:run'

Set-Location (Join-Path $root 'frontend')
if (-not (Test-Path 'node_modules')) { npm install }
npm run dev
