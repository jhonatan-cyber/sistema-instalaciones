#!/usr/bin/env bash
# Runs inside the workspace on the WSL host, invoked by Orca from
# orca.yaml `scripts.setup`. It must be idempotent: Orca re-runs it on every
# workspace creation and on `orca vm env doctor --run-setup`.
set -euo pipefail

log() { printf '[orca-setup] %s\n' "$*" >&2; }

REPO_ROOT="$(cd "$PWD" && pwd)"
cd "$REPO_ROOT"

# Bun is installed by scripts/orca-vm/wsl-bootstrap.sh, sometimes outside PATH.
if ! command -v bun >/dev/null 2>&1; then
  if [ -x "$HOME/.bun/bin/bun" ]; then
    export PATH="$HOME/.bun/bin:$PATH"
  else
    log "Bun is not installed on this host."
    log "Run scripts/orca-vm/wsl-bootstrap.sh once inside WSL, then retry."
    exit 1
  fi
fi
log "Using bun $(bun --version) at $(command -v bun)"

# Keep husky from failing in fresh clones and non-interactive shells.
export HUSKY=0

APPS=(sentrix-admin sentrix-ecomerce sentrix-app)

for app in "${APPS[@]}"; do
  app_dir="$REPO_ROOT/$app"
  if [ ! -d "$app_dir" ]; then
    log "Skipping $app (directory not present)"
    continue
  fi

  if [ ! -f "$app_dir/.env" ] && [ -f "$app_dir/.env.example" ]; then
    log "Creating $app/.env from .env.example"
    cp "$app_dir/.env.example" "$app_dir/.env"
  fi

  if [ -d "$app_dir/node_modules" ]; then
    log "Dependencies already installed for $app"
    continue
  fi

  log "Installing dependencies for $app"
  if [ "$app" = "sentrix-admin" ]; then
    # The admin postinstall also runs `prisma migrate deploy`, which needs a live
    # database. Install without scripts, then generate the client explicitly.
    ( cd "$app_dir" && bun install --frozen-lockfile --ignore-scripts )
  else
    ( cd "$app_dir" && bun install --frozen-lockfile )
  fi
done

if [ -d "$REPO_ROOT/sentrix-admin/prisma" ]; then
  log "Generating Prisma client for sentrix-admin"
  ( cd "$REPO_ROOT/sentrix-admin" && bunx prisma generate )
fi

log "Setup complete"
