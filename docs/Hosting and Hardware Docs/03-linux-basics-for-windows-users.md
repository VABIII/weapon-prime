# 03 — Linux Basics for Windows Users

Quick reference for administering the T440 from your Windows PC. Ubuntu Server has **no desktop** — you use **SSH** (remote terminal) for almost everything.

**SSH is live** on **weapon-x** at **`192.168.40.186`** (Part 3 complete 2026-08-29). Cable **T440 → router** for admin; the Cisco switch is not required yet.

If the server boots the wrong device after Ubuntu is installed: **F2 → System BIOS → Boot Settings → UEFI Boot Settings** — put Ubuntu at the top.

## Connect to the server

**Windows Terminal / PowerShell** (Windows 10+):

```powershell
ssh YOUR_USER@SERVER_IP
```

Example: `ssh vabiii@192.168.40.186` (hostname **weapon-x**)

**Helper scripts:** [ssh/README.md](ssh/README.md) — `Connect-WeaponX.ps1`, `Test-WeaponXConnection.ps1`

First connect asks to trust the host key — type `yes`.

**PuTTY** (alternative): enter IP, port 22, SSH, open session, login with username + password.

## Essential concepts

| Windows | Linux equivalent |
|---------|------------------|
| `C:\` drive | `/` (root filesystem) |
| Administrator | `root` (avoid daily use) |
| Run as admin | `sudo COMMAND` |
| Task Manager | `htop` or `docker ps` |
| Services | `systemctl` |
| Notepad | `nano FILE` |
| File Explorer path | `ls /path` |
| Copy | `cp source dest` |
| Move | `mv source dest` |

## Commands you will use often

```bash
# Where am I?
pwd

# List files
ls -la

# Change directory
cd /srv/clm/prod

# Edit a file (Ctrl+O save, Ctrl+X exit)
nano docker-compose.prod.yml

# Run one command as admin
sudo apt update

# View last 50 log lines from a service
journalctl -u clm-warm-sync.service -n 50 --no-pager

# Follow logs live (Ctrl+C to stop)
journalctl -u clm-host-monitor.service -f

# Docker containers
docker ps
docker compose logs -f postgres

# Disk space
df -h /srv/clm/prod /srv/clm/mirror

# Reboot (rare)
sudo reboot
```

## Copy files Windows → server

**scp** from PowerShell:

```powershell
scp C:\path\to\file vabiii@192.168.40.186:/srv/clm/prod/compose/
```

**WinSCP** (GUI): SFTP to same host/user — drag and drop files.

## systemd services (background jobs)

CLM uses `systemd` for warm sync and health monitor.

```bash
# Status
sudo systemctl status clm-warm-sync.timer

# Start / stop
sudo systemctl start clm-warm-sync.service
sudo systemctl stop clm-host-monitor.service

# Enable on boot
sudo systemctl enable clm-warm-sync.timer

# List timers (scheduled jobs)
systemctl list-timers
```

## Permissions

- Your user must be in group `docker` to run Docker without `sudo`.
- Files under `/srv/clm` should be owned by your admin user for compose edits.
- Use `sudo` only when the command requires root (install packages, edit `/etc`, manage services).

## When something breaks

1. Read the error message — often the last line tells you what's wrong.
2. Check service logs: `journalctl -u SERVICE_NAME -n 100 --no-pager`
3. Check Docker: `docker compose logs --tail=100`
4. Check disk: `df -h`
5. Health monitor: `http://SERVER_IP:5080` (LAN only)

## Do not do on production without a backup

- `rm -rf` on `/srv/clm`
- Reformatting a PERC virtual disk
- `docker volume prune` without understanding what it deletes

## Learn more (optional)

- [Ubuntu Server guide](https://ubuntu.com/server/docs)
- [Docker docs — Compose](https://docs.docker.com/compose/)

## Related

- [02-ubuntu-install-and-drivers.md](02-ubuntu-install-and-drivers.md)
- [05-clm-host-monitor.md](05-clm-host-monitor.md)
