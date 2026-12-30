#Requires -Version 5.1
<#
.SYNOPSIS
    Loads weapon-x.host.json from this folder.
#>
[CmdletBinding()]
param()

$ConfigPath = Join-Path $PSScriptRoot 'weapon-x.host.json'
if (-not (Test-Path -LiteralPath $ConfigPath)) {
    throw "Host config not found: $ConfigPath"
}

Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
