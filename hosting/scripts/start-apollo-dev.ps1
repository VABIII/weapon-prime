# Start apollo-redux against weapon-x LAN API (uses Windows Node — avoids WSL shim issues)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..\..\apollo-redux

if (-not (Test-Path .env.development)) {
    @"
VITE_CABLE_BASE_URL=http://192.168.40.186:5265
VITE_SITE_URL=http://localhost:5173
"@ | Set-Content -Path .env.development -Encoding utf8
}

$node = (Get-Command node -ErrorAction Stop).Source
Write-Host "Starting Vite at http://localhost:5173 (API: http://192.168.40.186:5265)" -ForegroundColor Cyan
& $node ".\node_modules\vite\bin\vite.js"
