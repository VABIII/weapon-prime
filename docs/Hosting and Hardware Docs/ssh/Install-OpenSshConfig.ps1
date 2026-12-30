#Requires -Version 5.1
<#
.SYNOPSIS
    Adds weapon-x host aliases to your user SSH config (~/.ssh/config).

.DESCRIPTION
    Merges ssh-config.snippet if the weapon-x Host block is not already present.
    After this, you can run: ssh weapon-x

.EXAMPLE
    .\Install-OpenSshConfig.ps1
#>
[CmdletBinding()]
param()

$snippetPath = Join-Path $PSScriptRoot 'ssh-config.snippet'
$sshDir = Join-Path $HOME '.ssh'
$configPath = Join-Path $sshDir 'config'

if (-not (Test-Path -LiteralPath $snippetPath)) {
    throw "Snippet not found: $snippetPath"
}

$snippet = Get-Content -LiteralPath $snippetPath -Raw

if (-not (Test-Path -LiteralPath $sshDir)) {
    New-Item -ItemType Directory -Path $sshDir -Force | Out-Null
}

if (Test-Path -LiteralPath $configPath) {
    $existing = Get-Content -LiteralPath $configPath -Raw
    if ($existing -match '(?m)^Host\s+weapon-x\b') {
        Write-Host "weapon-x already present in $configPath — no changes." -ForegroundColor Yellow
        return
    }
    Add-Content -LiteralPath $configPath -Value "`n$snippet"
} else {
    Set-Content -LiteralPath $configPath -Value $snippet.TrimEnd()
}

Write-Host "Updated $configPath" -ForegroundColor Green
Write-Host "Connect with: ssh weapon-x"
