param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}

if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
  throw "pg_restore was not found in PATH. Install PostgreSQL client tools first."
}

$resolvedBackup = Resolve-Path -LiteralPath $BackupFile
Write-Host "Verifying backup: $resolvedBackup"

& pg_restore --list $resolvedBackup | Out-Null

if ($LASTEXITCODE -ne 0) {
  throw "Backup verification failed with exit code $LASTEXITCODE"
}

$file = Get-Item -LiteralPath $resolvedBackup
Write-Host "Backup is readable: $($file.FullName) ($([Math]::Round($file.Length / 1MB, 2)) MB)"

