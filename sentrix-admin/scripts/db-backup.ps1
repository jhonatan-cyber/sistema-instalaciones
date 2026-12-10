param(
  [string]$OutputDir = "backups/production",
  [string]$DatabaseUrl = $env:DATABASE_URL
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) {
  throw "DATABASE_URL is required. Set it in the environment or pass -DatabaseUrl."
}

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  throw "pg_dump was not found in PATH. Install PostgreSQL client tools first."
}

$resolvedOutputDir = Resolve-Path -LiteralPath (New-Item -ItemType Directory -Force -Path $OutputDir)
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupPath = Join-Path $resolvedOutputDir "somme_backup_$timestamp.backup"

Write-Host "Creating PostgreSQL backup..."
Write-Host "Output: $backupPath"

& pg_dump $DatabaseUrl --format=custom --no-owner --no-acl --file $backupPath

if ($LASTEXITCODE -ne 0) {
  throw "pg_dump failed with exit code $LASTEXITCODE"
}

$file = Get-Item -LiteralPath $backupPath
Write-Host "Backup created successfully: $($file.FullName) ($([Math]::Round($file.Length / 1MB, 2)) MB)"

