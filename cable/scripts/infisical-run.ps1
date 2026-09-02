param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Command)
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location (Join-Path $Root "cable")
if (Get-Command infisical -ErrorAction SilentlyContinue) {
  & infisical run --projectId $env:INFISICAL_PROJECT_ID --env $(if ($env:INFISICAL_ENV) { $env:INFISICAL_ENV } else { "dev" }) -- @Command
} else {
  Write-Warning "Infisical CLI not found; running without secret injection."
  & @Command
}
