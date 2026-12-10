param(
  [string]$Repo = "jhonatan-cyber/somme",
  [string]$EnvFile = ".env.production"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $EnvFile)) {
  throw "No se encontro el archivo de entorno: $EnvFile"
}

gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
  throw "Debes autenticar GitHub CLI primero con 'gh auth login' o exportar GH_TOKEN."
}

$secretNames = @(
  "NODE_ENV",
  "DATABASE_URL",
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_API_URL",
  "CAPACITOR_SERVER_URL",
  "CAPACITOR_USE_SERVER",
  "NEXTAUTH_SECRET",
  "NEXTAUTH_URL",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
  "NEXT_PUBLIC_PUSHER_KEY",
  "NEXT_PUBLIC_PUSHER_CLUSTER",
  "PUSHER_APP_ID",
  "PUSHER_SECRET",
  "AI_BASE_URL",
  "AI_API_KEY",
  "AI_MODEL"
)

$values = @{}

foreach ($rawLine in Get-Content -LiteralPath $EnvFile) {
  $line = $rawLine.Trim()

  if (-not $line -or $line.StartsWith("#")) {
    continue
  }

  $parts = $line -split "=", 2
  if ($parts.Count -ne 2) {
    continue
  }

  $key = $parts[0].Trim()
  $value = $parts[1].Trim().Trim('"')

  if ($secretNames -contains $key) {
    $values[$key] = $value
  }
}

$missing = $secretNames | Where-Object { -not $values.ContainsKey($_) }
if ($missing.Count -gt 0) {
  throw "Faltan variables en ${EnvFile}: $($missing -join ', ')"
}

foreach ($name in $secretNames) {
  Write-Host "Configurando secret $name en $Repo..."
  gh secret set $name --repo $Repo --body $values[$name] | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "No se pudo configurar el secret $name en $Repo."
  }
}

Write-Host "Secrets cargados correctamente en $Repo."
