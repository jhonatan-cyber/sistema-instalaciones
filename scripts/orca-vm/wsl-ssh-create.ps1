#requires -Version 5
<#
  wsl-ssh-create.ps1 - local-side "create" step for the wsl-ubuntu recipe.

  Orca runs this on the Windows desktop from the repo root. It:
    1. resolves host/repo settings (env -> scripts/orca-vm/wsl-state.json -> defaults),
    2. makes sure the local WSL host has sshd running,
    3. pins the host key and clones/fetches the repo over SSH at projectRoot,
    4. prints exactly one line of JSON describing the SSH connection Orca dials.

  Nothing is installed here. The one-time host setup lives in wsl-bootstrap.sh.
#>
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

function Write-Log([string]$Message) {
    # stdout is reserved for the final JSON, so all progress goes to stderr.
    [Console]::Error.WriteLine("[wsl-ssh-create] $Message")
}

function Quote-Bash([string]$Value) {
    # Wrap a value in single quotes for bash, escaping embedded single quotes.
    return "'" + ($Value -replace "'", "'\''") + "'"
}

$ScriptDir = $PSScriptRoot
$RepoRoot = Split-Path -Parent (Split-Path -Parent $ScriptDir)
$StatePath = Join-Path $ScriptDir 'wsl-state.json'

$state = $null
if (Test-Path -LiteralPath $StatePath) {
    $state = Get-Content -LiteralPath $StatePath -Raw | ConvertFrom-Json
}

function Get-StateValue([string]$Key) {
    if ($null -eq $state) { return $null }
    $prop = $state.PSObject.Properties[$Key]
    if ($null -eq $prop) { return $null }
    $value = [string]$prop.Value
    if ([string]::IsNullOrWhiteSpace($value)) { return $null }
    return $value
}

function Resolve-Setting([string]$EnvName, [string]$StateKey, [string]$Default) {
    $fromEnv = [Environment]::GetEnvironmentVariable($EnvName)
    if (-not [string]::IsNullOrWhiteSpace($fromEnv)) { return $fromEnv }
    $fromState = Get-StateValue $StateKey
    if ($null -ne $fromState) { return $fromState }
    return $Default
}

function Resolve-RepoPath([string]$Value) {
    if ([System.IO.Path]::IsPathRooted($Value)) { return $Value }
    return [System.IO.Path]::GetFullPath((Join-Path $RepoRoot $Value))
}

$label       = Resolve-Setting 'WSL_LABEL'        'label'          'wsl-ubuntu'
$distro      = Resolve-Setting 'WSL_DISTRO'       'distro'         'Ubuntu'
$sshHost     = Resolve-Setting 'WSL_SSH_HOST'     'host'           '127.0.0.1'
$sshPortRaw  = Resolve-Setting 'WSL_SSH_PORT'     'sshPort'        '2222'
$sshUser     = Resolve-Setting 'WSL_SSH_USER'     'sshUsername'    'root'
$keyRaw      = Resolve-Setting 'WSL_IDENTITY_FILE' 'identityFile'  'scripts/orca-vm/secrets/id_ed25519'
$knownRaw    = Resolve-Setting 'WSL_KNOWN_HOSTS'  'knownHostsFile' 'scripts/orca-vm/secrets/known_hosts'
$projectRoot = Resolve-Setting 'WSL_PROJECT_ROOT' 'projectRoot'    '/workspaces/sistema-instalaciones'
$repoUrl     = Resolve-Setting 'ORCA_REPO_URL'    'repoUrl'        'https://github.com/jhonatan-cyber/sistema-instalaciones.git'
$repoRef     = Resolve-Setting 'ORCA_REPO_REF'    'repoRef'        'main'

if ([string]::IsNullOrWhiteSpace($repoUrl)) {
    $repoUrl = Resolve-Setting 'WSL_REPO_URL' 'repoUrl' 'https://github.com/jhonatan-cyber/sistema-instalaciones.git'
}
if ([string]::IsNullOrWhiteSpace($repoRef)) {
    $repoRef = Resolve-Setting 'WSL_REPO_REF' 'repoRef' 'main'
}

$sshPort = [int]$sshPortRaw
$keyPath = Resolve-RepoPath $keyRaw
$knownHostsPath = Resolve-RepoPath $knownRaw

$ssh = Join-Path $env:SystemRoot 'System32\OpenSSH\ssh.exe'
$sshKeygen = Join-Path $env:SystemRoot 'System32\OpenSSH\ssh-keygen.exe'
$sshKeyscan = Join-Path $env:SystemRoot 'System32\OpenSSH\ssh-keyscan.exe'
foreach ($tool in @($ssh, $sshKeygen, $sshKeyscan)) {
    if (-not (Test-Path -LiteralPath $tool)) {
        throw "Windows OpenSSH is missing: $tool"
    }
}

if (-not (Test-Path -LiteralPath $keyPath)) {
    Write-Log "SSH identity not found: $keyPath"
    Write-Log "Run the one-time host bootstrap first; it creates the key and authorizes it:"
    Write-Log "  wsl -d $distro -u root -e bash `"$RepoRoot/scripts/orca-vm/wsl-bootstrap.sh`""
    throw "missing SSH identity $keyPath"
}

$secretsDir = Split-Path -Parent $knownHostsPath
if (-not (Test-Path -LiteralPath $secretsDir)) {
    New-Item -ItemType Directory -Force -Path $secretsDir | Out-Null
}

# Make sure the local WSL distro is up and its sshd is listening. This is a no-op
# once the host is bootstrapped, and it fails quietly (SSH below reports the fix).
$wsl = Get-Command wsl.exe -ErrorAction SilentlyContinue
if ($null -ne $wsl -and -not [string]::IsNullOrWhiteSpace($distro)) {
    Write-Log "Ensuring WSL distro '$distro' and sshd are running"
    & wsl.exe -d $distro -u root -e bash -lc "install -d /run/sshd; /usr/sbin/sshd 2>/dev/null || true" 2>$null | Out-Null
}

# Pin the host key once. This host is the local WSL distro, so the key we scan is
# the one its own bootstrap generated.
$lookup = "[{0}]:{1}" -f $sshHost, $sshPort
$hostKnown = $false
if (Test-Path -LiteralPath $knownHostsPath) {
    & $sshKeygen -F $lookup -f $knownHostsPath 2>$null | Out-Null
    $hostKnown = ($LASTEXITCODE -eq 0)
}
if (-not $hostKnown) {
    Write-Log "Pinning SSH host key for $lookup"
    $hostKeyLine = $null
    if ($null -ne $wsl -and -not [string]::IsNullOrWhiteSpace($distro)) {
        # The host is the local WSL distro, so read its real host key directly.
        $pub = & wsl.exe -d $distro -u root -e bash -lc "cat /etc/ssh/ssh_host_ed25519_key.pub" 2>$null
        if ($LASTEXITCODE -eq 0 -and $null -ne $pub) {
            $pubText = ($pub | Out-String).Trim()
            if (-not [string]::IsNullOrWhiteSpace($pubText)) {
                $hostKeyLine = "[{0}]:{1} {2}" -f $sshHost, $sshPort, $pubText
            }
        }
    }
    if ([string]::IsNullOrWhiteSpace($hostKeyLine)) {
        $scan = & $sshKeyscan -p $sshPort -t ed25519 $sshHost 2>$null | Where-Object { $_ -and -not $_.StartsWith('#') }
        if ($LASTEXITCODE -ne 0 -or $null -eq $scan) {
            Write-Log "Cannot read the SSH host key at ${sshHost}:$sshPort."
            Write-Log "Bootstrap the WSL host, then re-run:"
            Write-Log "  wsl -d $distro -u root -e bash `"$RepoRoot/scripts/orca-vm/wsl-bootstrap.sh`""
            throw "SSH host unreachable"
        }
        $hostKeyLine = ($scan | Select-Object -First 1)
    }
    Add-Content -LiteralPath $knownHostsPath -Value $hostKeyLine -Encoding ascii
}

$remoteTemplate = @'
set -euo pipefail
export GIT_TERMINAL_PROMPT=0
PROJECT_ROOT=__PROJECT_ROOT__
REPO_URL=__REPO_URL__
REPO_REF=__REPO_REF__

mkdir -p "$(dirname "$PROJECT_ROOT")"
if [ ! -d "$PROJECT_ROOT/.git" ]; then
  echo "Cloning $REPO_URL into $PROJECT_ROOT" >&2
  git clone "$REPO_URL" "$PROJECT_ROOT" >&2
fi
cd "$PROJECT_ROOT"
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REPO_URL"
else
  git remote add origin "$REPO_URL"
fi
git fetch --prune origin "$REPO_REF" >&2
git checkout -B "$REPO_REF" FETCH_HEAD >&2
git rev-parse --show-toplevel >&2
'@

$remote = $remoteTemplate.Replace('__PROJECT_ROOT__', (Quote-Bash $projectRoot))
$remote = $remote.Replace('__REPO_URL__', (Quote-Bash $repoUrl))
$remote = $remote.Replace('__REPO_REF__', (Quote-Bash $repoRef))

$b64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($remote))
# Remote stdout is redirected to stderr so only the JSON below reaches stdout.
$remoteCommand = "printf '%s' $b64 | base64 -d | bash 1>&2"

$sshArgs = @(
    '-p', "$sshPort",
    '-o', 'BatchMode=yes',
    '-o', 'StrictHostKeyChecking=yes',
    '-o', "UserKnownHostsFile=$knownHostsPath",
    '-o', 'IdentitiesOnly=yes',
    '-o', 'ConnectTimeout=30',
    '-i', $keyPath,
    "$sshUser@$sshHost"
)

Write-Log "Syncing $repoRef at $sshUser@${sshHost}:$sshPort into $projectRoot"
& $ssh @sshArgs $remoteCommand
if ($LASTEXITCODE -ne 0) {
    throw "remote git sync failed with exit code $LASTEXITCODE"
}

$result = [ordered]@{
    schemaVersion = 1
    connection = [ordered]@{
        type = 'ssh'
        projectRoot = $projectRoot
        target = [ordered]@{
            label = $label
            host = $sshHost
            port = $sshPort
            username = $sshUser
            identityFile = $keyPath
            identitiesOnly = $true
        }
    }
}

[Console]::Out.WriteLine(($result | ConvertTo-Json -Compress -Depth 6))
