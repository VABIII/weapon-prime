#Requires -Version 5.1
<#
.SYNOPSIS
    Opens an interactive SSH session to weapon-x (T440).

.DESCRIPTION
    Reads connection settings from weapon-x.host.json and runs OpenSSH client.
    Password is prompted by ssh — never stored in this repo.

.EXAMPLE
    .\Connect-WeaponX.ps1

.EXAMPLE
    .\Connect-WeaponX.ps1 -Command "hostname && uptime"
#>
[CmdletBinding()]
param(
    [Parameter()]
    [string[]]$Command
)

$hostConfig = & (Join-Path $PSScriptRoot 'Get-WeaponXHost.ps1')
$target = '{0}@{1}' -f $hostConfig.SshUser, $hostConfig.LanIp

Write-Host "Connecting to $($hostConfig.Hostname) ($target) on port $($hostConfig.SshPort)..." -ForegroundColor Cyan
Write-Host "Disconnect: type exit, or press Ctrl+D" -ForegroundColor DarkGray

if ($Command) {
    $remote = $Command -join ' '
    & ssh -p $hostConfig.SshPort $target $remote
} else {
    & ssh -p $hostConfig.SshPort $target
}

exit $LASTEXITCODE
