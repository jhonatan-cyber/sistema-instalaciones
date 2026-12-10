param(
  [string]$BackupDir = "backups/production",
  [int]$KeepLatest = 14
)

$ErrorActionPreference = "Stop"

if ($KeepLatest -lt 1) {
  throw "KeepLatest must be greater than 0."
}

if (-not (Test-Path -LiteralPath $BackupDir)) {
  Write-Host "Backup directory does not exist: $BackupDir"
  exit 0
}

$backups = Get-ChildItem -LiteralPath $BackupDir -Filter "*.backup" |
  Sort-Object LastWriteTime -Descending

$toDelete = $backups | Select-Object -Skip $KeepLatest

foreach ($backup in $toDelete) {
  Write-Host "Deleting old backup: $($backup.FullName)"
  Remove-Item -LiteralPath $backup.FullName -Force
}

Write-Host "Backup pruning completed. Kept $([Math]::Min($KeepLatest, $backups.Count)) backup(s)."

