# 06 — CLM Admin Server (weapon-x)

**Canonical ops reference** for the Chatt Live Music (CLM) backend on the Dell T440. Use this after a shutdown, reboot, or when handing off server admin duties.

**Related:** [ssh/weapon-x.host.json](ssh/weapon-x.host.json) · [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) · [hosting/README](../../hosting/README.md)

---

## Quick access card

Matches your personal `Server.txt` — keep secrets in gitignored [`hosting/config/server-access.local.txt`](../../hosting/config/server-access.local.txt) (template: [`server-access.local.txt.example`](../../hosting/config/server-access.local.txt.example)).

| Item | Value |
|------|-------|
| **SSH command** | `ssh vabiii@192.168.40.186` |
| **Username** | `vabiii` |
| **Password** | In `hosting/config/server-access.local.txt` (not committed) |
| **Cockpit** | [https://192.168.40.186:9090](https://192.168.40.186:9090) (accept self-signed cert) |

Windows helpers: [Connect-WeaponX.ps1](ssh/Connect-WeaponX.ps1) · [Test-WeaponXConnection.ps1](ssh/Test-WeaponXConnection.ps1)

---

## Server identity

| Field | Value |
|-------|-------|
| Hostname | **weapon-x** |
| Model | Dell EMC PowerEdge T440 (Service Tag **1D1KXP3**) |
| OS | Ubuntu Server **26.04 LTS** |
| Admin user | **vabiii** |
| LAN IP | **192.168.40.186** (DHCP — reserve in router) |
| MAC address | **f4:ee:08:1b:2e:08** |
| Primary NIC | **eno1** (alt: `enp4s0f0`, `enxf4ee081b2e08`) |
| SSH port | **22** |
| SSH host key (ED25519) | `SHA256:pLWU0JGCj1zcyuZovold1CbkRBAdjeJ4leaM6i+j7cVk` |
| Physical path | Internet → home router LAN → T440 **eno1** (Cisco switch **not** in path for LAN test) |
| Netplan | `/etc/netplan/00-installer-config.yaml` — `dhcp4: true` on eno1 |

**Never store passwords in git.** Secrets live in gitignored files under [`hosting/config/`](../../hosting/config/) on your Windows machine and `/srv/clm/prod/compose/` on the server.

---

## What runs where (LAN test layout)

```mermaid
flowchart TB
  subgraph win [Windows_PC]
    apollo[apollo_redux :5173]
  end
  subgraph wx [weapon_x_192.168.40.186]
    cable[clm_cable_api :5265]
    pg[(Postgres cabledb :5432)]
    minio[MinIO :9000 / :9001]
    mercury[Mercury Playwright Docker on demand]
  end
  apollo -->|LAN| cable
  apollo -->|LAN posters| minio
  mercury -->|localhost| cable
  mercury -->|localhost| minio
  cable --> pg
  cable --> minio
```

| Component | How it runs | Auto on boot? |
|-----------|-------------|---------------|
| **Docker** | `docker.service` | Yes (if enabled) |
| **Postgres** | Container `cable-db` | Yes (`restart: unless-stopped`) |
| **MinIO** | Container `cable-minio` | Yes (`restart: unless-stopped`) |
| **Cable API** | `clm-cable-api.service` | Yes (if `systemctl enable`) |
| **Mercury scrape** | Manual or `mercury-scrape.timer` | Optional timer only |
| **Apollo UI** | Windows — `start-apollo-dev.ps1` | No — start from PC |

---

## Ports and URLs

| Service | On weapon-x | From Windows LAN |
|---------|-------------|------------------|
| SSH | `localhost:22` | `ssh vabiii@192.168.40.186` |
| Cockpit | `https://192.168.40.186:9090` | Browser (self-signed cert) |
| Cable API | `http://127.0.0.1:5265` | `http://192.168.40.186:5265` |
| Cable health | `/api/health` | Same path on LAN URL |
| MinIO API | `http://127.0.0.1:9000` | `http://192.168.40.186:9000` |
| MinIO console | `http://127.0.0.1:9001` | `http://192.168.40.186:9001` |
| Apollo dev | — | `http://localhost:5173` |
| Postgres | `localhost:5432` | Not exposed (LAN internal only) |

**Firewall (ufw):** SSH (22), Cockpit (9090), plus LAN-scoped **5265** and **9000** from `192.168.40.0/24`. Do **not** port-forward 5265/9000 on the router.

---

## Paths on weapon-x

```text
/srv/clm/prod/
  postgres/          # Postgres data (bind mount)
  minio/             # MinIO data (bind mount)
    compose/
    docker-compose.prod.yml
    .env                         # Docker secrets (POSTGRES_*, MINIO_ROOT_*)
    cable-api.lan.env            # Cable API env (gitignored template: cable-api.lan.env.example)
    cable/                       # CableApi source + migrations
    scripts/                     # clm-stack-start.sh, stop, status (no sudo required)
    mercury_redux/               # Scrapers + run-mercury-docker.sh
      .env                       # Mercury ingest (gitignored)
/usr/local/bin/
  clm-stack-start.sh             # Install from repo (see below)
  clm-stack-stop.sh
  clm-stack-status.sh
/etc/systemd/system/
  clm-cable-api.service
  mercury-scrape.service         # Optional
  mercury-scrape.timer           # Optional
```

---

## Config files (Windows → server)

| Purpose | Local template | Local secret (gitignored) | On weapon-x |
|---------|----------------|-------------------------|-------------|
| Docker Postgres/MinIO | [`hosting/config/.env.prod.example`](../../hosting/config/.env.prod.example) | `hosting/config/.env.prod` | `/srv/clm/prod/compose/.env` |
| Cable API | [`hosting/config/cable-api.lan.env.example`](../../hosting/config/cable-api.lan.env.example) | `hosting/config/cable-api.lan.env` | `/srv/clm/prod/compose/cable-api.lan.env` |
| Mercury | [`mercury_redux/.env.example`](../../mercury_redux/.env.example) | — | `/srv/clm/prod/compose/mercury_redux/.env` |
| SSH deploy | — | `hosting/config/.ssh-deploy` or `$env:WEAPONX_SSH_PASSWORD` | — |
| Server SSH / Cockpit | [`server-access.local.txt.example`](config/server-access.local.txt.example) | `hosting/config/server-access.local.txt` | — |
| Apollo | — | `apollo-redux/.env.development` | — (Windows only) |

**Important:** `Minio__PublicBaseUrl` and `MINIO_PUBLIC_BASE_URL` must use **`http://192.168.40.186:9000`** so poster images load in the Windows browser.

Cable runs with **`ASPNETCORE_ENVIRONMENT=Development`** on weapon-x LAN test so dev users and the Mercury service account are seeded.

---

## Dev login credentials (LAN test / Development)

From [00-replication-index.md](../Runbooks/00-replication-index.md) — safe for local/LAN test only:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@chattlivemusic.local | ChangeMeDev123! |
| Community demo | demo@chattlivemusic.local | CommunityDev123! |
| Community demo 2 | demo2@chattlivemusic.local | CommunityDev123! |
| Mercury service | mercury-service@chattlivemusic.local | MercuryDevService123! |
| Ingest API key | — | dev-ingest-key-change-me |

**Postgres (weapon-x):** user `vern`, database `cabledb`, port **5432** — password in `.env` / `cable-api.lan.env` (not the local dev `5433` stack).

---

## One-time: install ops scripts on weapon-x

From Windows (repo root):

```powershell
scp hosting/scripts/clm-stack-start.sh hosting/scripts/clm-stack-stop.sh hosting/scripts/clm-stack-status.sh vabiii@192.168.40.186:/tmp/
```

On weapon-x (requires sudo for `/usr/local/bin`):

```bash
sudo cp /tmp/clm-stack-start.sh /tmp/clm-stack-stop.sh /tmp/clm-stack-status.sh /usr/local/bin/
sudo chmod +x /usr/local/bin/clm-stack-*.sh
```

**No sudo:** scripts are also installed at `/srv/clm/prod/compose/scripts/` (Windows `Start-ClmStack.ps1` finds them automatically).

Enable services to survive reboot:

```bash
sudo systemctl enable docker clm-cable-api.service
```

Optional Mercury timer (every 6h):

```bash
sudo cp /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.service /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now mercury-scrape.timer
```

---

## Start / stop — quick reference

### From Windows (recommended)

```powershell
cd C:\Users\tbeng\Desktop\weapon-prime\hosting\scripts

# Start server + Apollo UI
.\Start-ClmStack.ps1

# Start server only (no Vite)
.\Start-ClmStack.ps1 -ServerOnly

# Stop Apollo (:5173) + server stack
.\Stop-ClmStack.ps1

# Stop server only
.\Stop-ClmStack.ps1 -ServerOnly
```

Scripts SSH to weapon-x using [`Get-WeaponXHost.ps1`](ssh/Get-WeaponXHost.ps1). If `/usr/local/bin/clm-stack-*.sh` is not installed yet, they pipe the repo scripts over SSH automatically.

### On weapon-x (SSH session)

```bash
/srv/clm/prod/compose/scripts/clm-stack-start.sh      # Docker up → wait Postgres → start Cable API
/srv/clm/prod/compose/scripts/clm-stack-status.sh     # Health + container summary
/srv/clm/prod/compose/scripts/clm-stack-stop.sh       # Stop Cable API → docker compose down
```

From Windows **one-liner**, use **`ssh -t`** so `sudo` can prompt:

```powershell
ssh -t vabiii@192.168.40.186 "/srv/clm/prod/compose/scripts/clm-stack-stop.sh"
```

Without `-t`, Postgres/MinIO may stop but **Cable API can keep running** on `:5265`.

### Apollo only (Windows)

```powershell
.\hosting\scripts\start-apollo-dev.ps1
```

Requires weapon-x stack already up. Uses **Windows Node** (not WSL npm) for Vite.

---

## Startup order (what the scripts do)

**Start:**

1. Ensure `docker.service` is running
2. `docker compose up -d` — Postgres + MinIO
3. Wait until `pg_isready` succeeds on `cable-db`
4. `systemctl start clm-cable-api.service`
5. Verify `GET /api/health` and MinIO health

**Stop:**

1. `systemctl stop clm-cable-api.service` — drain API first
2. `docker compose down` — stop Postgres + MinIO containers

**Data is preserved** on `/srv/clm/prod/postgres` and `/srv/clm/prod/minio` bind mounts.

---

## After a full server shutdown or power loss

1. Wait for weapon-x to boot (or wake from sleep if applicable)
2. Verify IP still `192.168.40.186`: `ip a show eno1` on console if SSH fails
3. From Windows: `.\hosting\scripts\Start-ClmStack.ps1 -ServerOnly`
4. Confirm: `curl.exe http://192.168.40.186:5265/api/health`
5. Start Apollo: `.\Start-ClmStack.ps1` or `start-apollo-dev.ps1`

If Docker containers have `restart: unless-stopped`, Postgres and MinIO may already be up; `clm-stack-start.sh` is safe to re-run.

---

## Mercury (live venue scrape)

**Not** started by `clm-stack-start.sh`. Run when you need fresh events:

```bash
/srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
```

Uses Playwright Docker (Ubuntu 26.04 has no native Chromium). Takes ~15–20 minutes for all five venues. See [05-mercury-scraper-guide.md](../Runbooks/05-mercury-scraper-guide.md).

Verify: `curl http://192.168.40.186:5265/api/events` from Windows.

---

## Health checks

| Check | Command |
|-------|---------|
| Ping | `ping 192.168.40.186` |
| Cable health | `curl.exe http://192.168.40.186:5265/api/health` |
| Events | `curl.exe http://192.168.40.186:5265/api/events` |
| MinIO | `curl.exe http://192.168.40.186:9000/minio/health/live` |
| Containers | `ssh vabiii@192.168.40.186 docker ps` |
| Cable logs | `ssh vabiii@192.168.40.186 "sudo journalctl -u clm-cable-api.service -n 50 --no-pager"` |
| Full status | `ssh vabiii@192.168.40.186 clm-stack-status.sh` |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| SSH connection refused | Check server power; verify IP with `ip a show eno1`; update [weapon-x.host.json](ssh/weapon-x.host.json) |
| `:5265` still works after "stop" | Cable API still running — you ran SSH without `-t`; use `ssh -t ... clm-stack-stop.sh` or `sudo systemctl stop clm-cable-api` on weapon-x |
| `sudo: A terminal is required` | Add **`-t`** to ssh: `ssh -t vabiii@192.168.40.186 '...'` |
| Apollo loads, no events | Run Mercury Docker scrape; confirm migrations ran |
| Posters broken in Apollo | `Minio__PublicBaseUrl` must be LAN IP, not `localhost` |
| `sudo` password prompts in scripts | Normal for `systemctl`; consider passwordless sudo for docker/systemctl for `vabiii` (optional hardening tradeoff) |
| Mercury fails on host Node | Use Docker wrapper only — do not `npm run install:browsers` on Ubuntu 26.04 |
| Windows Apollo npm/sharp errors | Use `start-apollo-dev.ps1` (Windows Node path) |

---

## Re-deploy from scratch

Full automated deploy (Cable + Docker + systemd + ufw):

```powershell
$env:WEAPONX_SSH_PASSWORD = "<ssh-password>"
python hosting/scripts/deploy-lan-test.py
```

Mercury is separate — [LAN test plan Phase 2b](../lan_backend_test_env_b116c45a.plan.md).

---

## Disk layout (PERC)

| Virtual disk | RAID | Mount | Purpose |
|--------------|------|-------|---------|
| VD_OS | Single | `/` | Ubuntu + `/srv/clm/backups`, health logs |
| VD_Prod | RAID 1 | `/srv/clm/prod` | Live Postgres, MinIO, compose |
| VD_Mirror | RAID 1 | `/srv/clm/mirror` | Warm-sync replica (not yet active) |

Details: [01-disk-layout-perc-raid.md](01-disk-layout-perc-raid.md)

---

## Not yet deployed (Phase 5 ops)

- Cloudflare Tunnel (public HTTPS)
- Warm mirror sync (`clm-warm-sync.timer`)
- CLM host monitor (`:5080`)
- Off-site encrypted backups
- AWS Apollo CDN (LAN test uses Windows Vite)

→ [08-delivery-roadmap.md](../Synthesized/08-delivery-roadmap.md)

---

## Script index

| Script | Where | Purpose |
|--------|-------|---------|
| [`clm-stack-start.sh`](../../hosting/scripts/clm-stack-start.sh) | weapon-x | Start Docker + Cable API |
| [`clm-stack-stop.sh`](../../hosting/scripts/clm-stack-stop.sh) | weapon-x | Stop Cable API + Docker |
| [`clm-stack-status.sh`](../../hosting/scripts/clm-stack-status.sh) | weapon-x | Health summary |
| [`Start-ClmStack.ps1`](../../hosting/scripts/Start-ClmStack.ps1) | Windows | Remote start + optional Apollo |
| [`Stop-ClmStack.ps1`](../../hosting/scripts/Stop-ClmStack.ps1) | Windows | Stop Apollo + remote stack |
| [`start-apollo-dev.ps1`](../../hosting/scripts/start-apollo-dev.ps1) | Windows | Apollo only |
| [`deploy-lan-test.py`](../../hosting/scripts/deploy-lan-test.py) | Windows | Full initial deploy |
| [`run-mercury-docker.sh`](../../mercury_redux/scripts/run-mercury-docker.sh) | weapon-x | Live venue scrape |

---

## SSH helpers (Windows)

| Script | Purpose |
|--------|---------|
| [Connect-WeaponX.ps1](ssh/Connect-WeaponX.ps1) | Interactive SSH |
| [Test-WeaponXConnection.ps1](ssh/Test-WeaponXConnection.ps1) | Ping + port 22 |
| [Install-OpenSshConfig.ps1](ssh/Install-OpenSshConfig.ps1) | `ssh weapon-x` alias |

See [ssh/README.md](ssh/README.md).
