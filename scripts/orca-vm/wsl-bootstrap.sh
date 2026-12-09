#!/usr/bin/env bash
# One-time preparation of the persistent WSL2 Ubuntu host used by the
# `wsl-ubuntu` Orca environment recipe.
#
# Run it once from Windows (note: `-u root`):
#   wsl -d Ubuntu -u root -e bash /mnt/d/DEV/sistema-instalaciones/scripts/orca-vm/wsl-bootstrap.sh
#
# It is idempotent. It installs the toolchain, creates the SSH keypair the
# desktop uses, authorizes it for the SSH user, and starts sshd on WSL_SSH_PORT
# (default 2222). Interactive sign-in (gh, opencode) is left to the user.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SECRETS_DIR="$SCRIPT_DIR/secrets"
KEY_PATH="$SECRETS_DIR/id_ed25519"
SSH_PORT="${WSL_SSH_PORT:-2222}"
SSH_USER="${WSL_SSH_USER:-root}"

log() { printf '[wsl-bootstrap] %s\n' "$*" >&2; }

link_into_usr_local() {
  local name="$1"; shift
  if command -v "$name" >/dev/null 2>&1; then
    return 0
  fi
  local candidate
  for candidate in "$@"; do
    if [ -x "$candidate" ]; then
      ln -sf "$candidate" "/usr/local/bin/$name"
      log "Linked $name -> $candidate"
      return 0
    fi
  done
  return 1
}

if [ "$(id -u)" -ne 0 ]; then
  log "Run this as root: wsl -d Ubuntu -u root -e bash $0"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

log "Installing base packages"
apt-get update -y
apt-get install -y --no-install-recommends \
  openssh-server openssh-client git curl ca-certificates unzip jq xz-utils procps

if ! command -v node >/dev/null 2>&1; then
  log "Installing Node.js"
  apt-get install -y --no-install-recommends nodejs
fi

if ! command -v bun >/dev/null 2>&1; then
  log "Installing Bun"
  curl -fsSL https://bun.sh/install | bash
fi
link_into_usr_local bun "$HOME/.bun/bin/bun" "/root/.bun/bin/bun" || log "Bun installed but not linked"

if ! command -v gh >/dev/null 2>&1; then
  log "Installing GitHub CLI"
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
    -o /etc/apt/keyrings/githubcli-archive-keyring.gpg
  chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
    > /etc/apt/sources.list.d/github-cli.list
  apt-get update -y
  apt-get install -y gh
fi

if ! command -v opencode >/dev/null 2>&1; then
  log "Installing OpenCode"
  curl -fsSL https://opencode.ai/install | bash
fi
link_into_usr_local opencode \
  "$HOME/.opencode/bin/opencode" "/root/.opencode/bin/opencode" \
  "$HOME/.local/bin/opencode" || log "OpenCode installed but not linked"

# --- SSH keypair -----------------------------------------------------------
# Prefer Windows ssh-keygen through WSL interop so the private key gets normal
# Windows ACLs (the desktop OpenSSH client refuses files that are too open).
mkdir -p "$SECRETS_DIR"
if [ ! -f "$KEY_PATH" ]; then
  log "Creating SSH keypair at $KEY_PATH"
  win_keygen="/mnt/c/Windows/System32/OpenSSH/ssh-keygen.exe"
  if [ -x "$win_keygen" ] && command -v wslpath >/dev/null 2>&1; then
    win_path="$(wslpath -w "$KEY_PATH")"
    "$win_keygen" -q -t ed25519 -N '' -C 'orca-wsl' -f "$win_path"
  else
    ssh-keygen -q -t ed25519 -N '' -C 'orca-wsl' -f "$KEY_PATH"
  fi
fi
if [ ! -f "$KEY_PATH.pub" ]; then
  log "Public key missing next to $KEY_PATH; regenerate the pair."
  exit 1
fi

# --- authorized_keys -------------------------------------------------------
user_home="$(getent passwd "$SSH_USER" | cut -d: -f6)"
if [ -z "$user_home" ]; then
  log "Unknown SSH user: $SSH_USER"
  exit 1
fi
install -d -m 0700 "$user_home/.ssh"
authorized="$user_home/.ssh/authorized_keys"
touch "$authorized"
if ! grep -qxF "$(cat "$KEY_PATH.pub")" "$authorized" 2>/dev/null; then
  cat "$KEY_PATH.pub" >> "$authorized"
  log "Authorized the Orca key for $SSH_USER"
fi
chmod 600 "$authorized"
chown "$SSH_USER":"$SSH_USER" "$user_home/.ssh" "$authorized" 2>/dev/null || true

# --- sshd ------------------------------------------------------------------
log "Configuring sshd on port $SSH_PORT"
install -d -m 0755 /etc/ssh/sshd_config.d
cat > /etc/ssh/sshd_config.d/99-orca.conf <<EOF
Port $SSH_PORT
PermitRootLogin prohibit-password
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
ChallengeResponseAuthentication no
AllowUsers $SSH_USER
EOF

install -d -m 0755 /run/sshd
ssh-keygen -A >/dev/null 2>&1 || true
/usr/sbin/sshd -t
if pgrep -x sshd >/dev/null 2>&1; then
  log "sshd is already running"
else
  /usr/sbin/sshd
  log "Started sshd on port $SSH_PORT"
fi

log "Host ready. Next, run these once inside the host:"
log "  ssh -p $SSH_PORT $SSH_USER@127.0.0.1"
log "  gh auth login && gh auth setup-git"
log "  opencode auth login"
log "Tool summary:"
for tool in git node bun gh opencode sshd; do
  if command -v "$tool" >/dev/null 2>&1; then
    log "  $tool = $(command -v "$tool")"
  else
    log "  $tool = MISSING"
  fi
done
