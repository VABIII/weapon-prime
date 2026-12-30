#Requires -Version 5.1
<#
.SYNOPSIS
    Ends SSH sessions to weapon-x from this Windows PC.

.DESCRIPTION
    By default, prints how to leave an interactive SSH session (type exit).
    Use -Force to terminate local ssh.exe processes (closes all SSH windows).

.EXAMPLE
    .\Disconnect-WeaponX.ps1

.EXAMPLE
    .\Disconnect-WeaponX.ps1 -Force
#>
[CmdletBinding()]
param(
    [switch]$Force
)

$hostConfig = & (Join-Path $PSScriptRoot 'Get-WeaponXHost.ps1')

Write-Host "weapon-x SSH disconnect" -ForegroundColor Cyan
Write-Host ""
Write-Host "Inside an active SSH session:" -ForegroundColor Yellow
Write-Host "  exit          # or Ctrl+D"
Write-Host ""
Write-Host "Target: $($hostConfig.SshUser)@$($hostConfig.LanIp) ($($hostConfig.Hostname))"

if (-not $Force) {
    Write-Host ""
    Write-Host "To force-close all local ssh.exe processes on this PC, run:" -ForegroundColor DarkGray
    Write-Host "  .\Disconnect-WeaponX.ps1 -Force"
    return
}

$processes = Get-Process -Name ssh -ErrorAction SilentlyContinue
if (-not $processes) {
    Write-Host "No ssh.exe processes found." -ForegroundColor Green
    return
}

Write-Host ""
Write-Host "Stopping $($processes.Count) ssh.exe process(es)..." -ForegroundColor Yellow
$processes | Stop-Process -Force
Write-Host "Done." -ForegroundColor Green
