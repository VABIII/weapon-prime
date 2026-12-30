#Requires -Version 5.1
<#
.SYNOPSIS
    Stop Apollo on Windows (if running) and shut down CLM backend on weapon-x.

.EXAMPLE
    .\Stop-ClmStack.ps1

.EXAMPLE
    .\Stop-ClmStack.ps1 -ServerOnly
#>
[CmdletBinding()]
param(
    [switch]$ServerOnly
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$SshDir = Join-Path $RepoRoot "docs\Hosting and Hardware Docs\ssh"
$HostConfig = & (Join-Path $SshDir "Get-WeaponXHost.ps1")
$Target = "{0}@{1}" -f $HostConfig.SshUser, $HostConfig.LanIp
$RemoteScript = "/usr/local/bin/clm-stack-stop.sh"
$RemoteScriptFallback = "/srv/clm/prod/compose/scripts/clm-stack-stop.sh"
$LocalScript = Join-Path $PSScriptRoot "clm-stack-stop.sh"

if (-not $ServerOnly) {
    $viteOn5173 = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
    if ($viteOn5173) {
        Write-Host "Stopping process listening on :5173 (Apollo/Vite)..." -ForegroundColor Yellow
        $viteOn5173 | ForEach-Object {
            Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    } else {
        Write-Host "Nothing listening on :5173 — Apollo may already be stopped." -ForegroundColor DarkGray
    }
}

Write-Host "Stopping CLM stack on $($HostConfig.Hostname)..." -ForegroundColor Cyan

$remoteCmd = @"
if [ -x '$RemoteScript' ]; then '$RemoteScript'
elif [ -x '$RemoteScriptFallback' ]; then '$RemoteScriptFallback'
else bash -s
fi
"@

if (Test-Path -LiteralPath $LocalScript) {
    Get-Content -LiteralPath $LocalScript -Raw | & ssh -t -p $HostConfig.SshPort $Target $remoteCmd
} else {
    & ssh -t -p $HostConfig.SshPort $Target $RemoteScript
}

Write-Host "CLM stack stopped on weapon-x." -ForegroundColor Green
