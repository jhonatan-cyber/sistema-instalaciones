# Orca per-workspace environment (WSL2 + SSH)

This repository ships an [Orca](https://orca.dev) per-workspace environment
recipe that runs each workspace inside the local **WSL2 Ubuntu** distro and
connects to it over SSH. It is free, needs no cloud account, and keeps the
machine persistent between workspaces.

| File | Purpose |
| --- | --- |
| `orca.yaml` | Declares the `wsl-ubuntu` recipe and `scripts.setup`. |
| `scripts/orca-vm/wsl-ssh-create.cmd` | Windows entry point Orca runs locally. |
| `scripts/orca-vm/wsl-ssh-create.ps1` | Drafts the SSH connection and clones the repo on the host. |
| `scripts/orca-vm/wsl-state.json` | Non-secret host, port, paths, and repo settings. |
| `scripts/orca-vm/setup.sh` | Runs inside the workspace: `.env`, dependencies, Prisma client. |
| `scripts/orca-vm/wsl-bootstrap.sh` | One-time host preparation (toolchain + sshd + key). |
| `scripts/orca-vm/secrets/` | Ignored directory for the SSH key and pinned `known_hosts`. |

## 1. One-time host preparation

From Windows, with the repository at its normal path:

```powershell
wsl -d Ubuntu -u root -e bash /mnt/d/DEV/sistema-instalaciones/scripts/orca-vm/wsl-bootstrap.sh
```

The script installs `openssh-server`, Node.js, Bun, GitHub CLI and OpenCode,
creates the SSH keypair the desktop uses, authorizes it, and starts `sshd` on
port `2222`. It is safe to re-run.

Then finish the interactive steps **inside** the host (they are intentionally
not automated and no secret is written by this repository):

```powershell
ssh -p 2222 root@127.0.0.1
gh auth login && gh auth setup-git   # Git fetch and dry-run push
opencode auth login                  # agent used in this environment
exit
```

`orca vm env doctor` checks Git fetch and a **dry-run push**. The repository is
public, so clone and fetch work anonymously, but the push probe needs a write
credential on the host: that is what `gh auth login` + `gh auth setup-git`
provide. A coding-agent CLI must also be installed for the agent check.

## 2. Create a workspace

In Orca's composer pick the **WSL Ubuntu (SSH)** environment. Orca runs the
recipe's `create`, which:

1. starts the WSL distro and `sshd` if needed,
2. pins the host key in `scripts/orca-vm/secrets/known_hosts`,
3. clones/fetches `main` into `/workspaces/sistema-instalaciones` over SSH,
4. returns the SSH connection block Orca dials.

Then `scripts.setup` runs inside the workspace and installs dependencies for
`sentrix-admin`, `sentrix-ecomerce`, and `sentrix-app`, copying each
`.env.example` to `.env` when missing. The admin app's `postinstall` is skipped
because it also runs `prisma migrate deploy`, which needs a live PostgreSQL
database; the Prisma client is generated explicitly instead.

## Why `destroy: none`

The WSL host is persistent and shared by every workspace, so there is nothing
for Orca to delete. `orca vm recipe doctor` reports this as a warning by
design; it is expected here. Orca still opens and closes its own SSH relay on
sleep, wake, and delete. To clean up by hand you would remove
`/workspaces/...` inside WSL or unregister the distro, which is intentionally
not automatic.

## Overrides

`wsl-ssh-create.ps1` resolves each value from the environment first, then
`wsl-state.json`, then a built-in default. Useful variables:

| Variable | Default |
| --- | --- |
| `WSL_DISTRO` | `Ubuntu` |
| `WSL_SSH_HOST` | `127.0.0.1` |
| `WSL_SSH_PORT` | `2222` |
| `WSL_SSH_USER` | `root` |
| `WSL_PROJECT_ROOT` | `/workspaces/sistema-instalaciones` |
| `WSL_IDENTITY_FILE` | `scripts/orca-vm/secrets/id_ed25519` |
| `WSL_KNOWN_HOSTS` | `scripts/orca-vm/secrets/known_hosts` |

`ORCA_REPO_URL` and `ORCA_REPO_REF`, when Orca supplies them, take precedence
over the state file so the recipe imports the exact ref the composer selected.

## Troubleshooting

- **`missing SSH identity`** — run the bootstrap step above.
- **`Cannot read the SSH host key`** — the distro or `sshd` is not running;
  re-run the bootstrap.
- **`A dry-run push ... was refused`** — on the host, run
  `gh auth login && gh auth setup-git`.
- **`Bun is not installed`** during setup — re-run the bootstrap on the host.
- **Port 2222 already taken** — set `WSL_SSH_PORT` and update `wsl-state.json`
  (or the environment) to match, then re-run the bootstrap.
