param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,

  [string]$DatabaseUrl = $env:DATABASE_URL,
  [switch]$Clean
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) {
  throw "DATABASE_URL is required. Set it in the environment or pass -DatabaseUrl."
}

if (-not (Test-Path -LiteralPath $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}

if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
  throw "pg_restore was not found in PATH. Install PostgreSQL client tools first."
}

$resolvedBackup = Resolve-Path -LiteralPath $BackupFile
$cleanArgs = @()

if ($Clean) {
  $cleanArgs = @("--clean", "--if-exists")
}

Write-Host "Restoring PostgreSQL backup..."
Write-Host "Backup: $resolvedBackup"
Write-Host "Clean: $Clean"

& pg_restore @cleanArgs --no-owner --no-acl --dbname $DatabaseUrl $resolvedBackup

if ($LASTEXITCODE -ne 0) {
  throw "pg_restore failed with exit code $LASTEXITCODE"
}

Write-Host "Restore completed successfully."

