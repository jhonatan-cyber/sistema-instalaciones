$ErrorActionPreference = "Stop"

function New-Base64Secret([int]$Bytes = 48) {
  $buffer = New-Object byte[] $Bytes
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($buffer)
    return [Convert]::ToBase64String($buffer)
  } finally {
    $rng.Dispose()
  }
}

Write-Host "Generated secrets. Store them in your password manager, VPS env and GitHub Secrets."
Write-Host ""
Write-Host "NEXTAUTH_SECRET=$(New-Base64Secret 48)"
Write-Host "APP_ENCRYPTION_SECRET=$(New-Base64Secret 32)"
Write-Host ""
Write-Host "VAPID keys:"
Write-Host "Run: npx web-push generate-vapid-keys"
Write-Host ""
Write-Host "Provider secrets that must be rotated in external dashboards:"
Write-Host "- DATABASE_URL password: rotate in PostgreSQL/server"
Write-Host "- AI_API_KEY: rotate in AI provider dashboard"
Write-Host "- PUSHER_SECRET: rotate in Pusher dashboard"
