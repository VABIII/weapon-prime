#Requires -Version 5.1
<#
.SYNOPSIS
    Pings weapon-x and checks whether SSH port 22 is reachable.

.EXAMPLE
    .\Test-WeaponXConnection.ps1
#>
[CmdletBinding()]
param()

$hostConfig = & (Join-Path $PSScriptRoot 'Get-WeaponXHost.ps1')
$ip = $hostConfig.LanIp
$port = [int]$hostConfig.SshPort

Write-Host "Testing $($hostConfig.Hostname) at $ip ..." -ForegroundColor Cyan

$pingOk = $false
try {
    $ping = Test-Connection -ComputerName $ip -Count 2 -Quiet -ErrorAction Stop
    $pingOk = [bool]$ping
} catch {
    $pingOk = $false
}

Write-Host ("  Ping:     {0}" -f ($(if ($pingOk) { 'OK' } else { 'FAILED' }))) -ForegroundColor $(if ($pingOk) { 'Green' } else { 'Red' })

$tcpOk = $false
try {
    $tcp = Test-NetConnection -ComputerName $ip -Port $port -WarningAction SilentlyContinue -ErrorAction Stop
    $tcpOk = $tcp.TcpTestSucceeded
} catch {
    $tcpOk = $false
}

Write-Host ("  SSH ({0}): {1}" -f $port, $(if ($tcpOk) { 'OK' } else { 'FAILED' })) -ForegroundColor $(if ($tcpOk) { 'Green' } else { 'Red' })

if ($pingOk -and $tcpOk) {
    Write-Host ""
    Write-Host "Ready. Connect with:" -ForegroundColor Green
    Write-Host "  .\Connect-WeaponX.ps1"
    Write-Host "  ssh $($hostConfig.SshUser)@$ip"
    exit 0
}

Write-Host ""
Write-Host "Connection failed. Check cable, server power, and IP (ip a show eno1 on console)." -ForegroundColor Yellow
exit 1
