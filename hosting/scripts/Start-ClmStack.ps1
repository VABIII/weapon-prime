#Requires -Version 5.1
<#
.SYNOPSIS
    Start CLM backend on weapon-x and optionally Apollo on Windows.

.DESCRIPTION
    SSH to weapon-x and run clm-stack-start.sh, then optionally launch apollo-redux.

.EXAMPLE
    .\Start-ClmStack.ps1

.EXAMPLE
    .\Start-ClmStack.ps1 -ServerOnly
#>
[CmdletBinding()]
param(
    [switch]$ServerOnly,
    [switch]$SkipStatus
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$SshDir = Join-Path $RepoRoot "docs\Hosting and Hardware Docs\ssh"
$HostConfig = & (Join-Path $SshDir "Get-WeaponXHost.ps1")
$Target = "{0}@{1}" -f $HostConfig.SshUser, $HostConfig.LanIp
$RemoteScript = "/usr/local/bin/clm-stack-start.sh"
$RemoteScriptFallback = "/srv/clm/prod/compose/scripts/clm-stack-start.sh"
$LocalScript = Join-Path $PSScriptRoot "clm-stack-start.sh"

Write-Host "Starting CLM stack on $($HostConfig.Hostname) ($($HostConfig.LanIp))..." -ForegroundColor Cyan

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

if (-not $SkipStatus) {
    Write-Host "`nStatus:" -ForegroundColor Cyan
    $statusScript = Join-Path $PSScriptRoot "clm-stack-status.sh"
    if (Test-Path -LiteralPath $statusScript) {
        Get-Content -LiteralPath $statusScript -Raw | & ssh -t -p $HostConfig.SshPort $Target "bash -s"
    }
}

if ($ServerOnly) {
    Write-Host "`nServer stack started. Apollo not launched (-ServerOnly)." -ForegroundColor Green
    exit 0
}

Write-Host "`nStarting Apollo (Windows)..." -ForegroundColor Cyan
Write-Host "Press Ctrl+C in the Apollo window to stop Vite only — run Stop-ClmStack.ps1 to stop the server." -ForegroundColor DarkGray
& (Join-Path $PSScriptRoot "start-apollo-dev.ps1")
