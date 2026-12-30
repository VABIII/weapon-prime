---
name: LAN Backend Test Env
overview: Deploy Postgres, MinIO, Cable API, and Mercury on weapon-x (192.168.40.186) over home LAN; run apollo-redux on Windows; verify end-to-end without Cisco switch or Cloudflare Tunnel. Status — live (Part 8 completed 2026-09-04; authoritative snapshot 2026-11-02, stack unchanged).
todos:
  - id: verify-workspace
    content: Confirm weapon-prime clone on dev branch — cable/, apollo-redux/, mercury_redux/, and hosting/ present (monorepo; no submodules)
    status: completed
  - id: create-env
    content: Create hosting/config/.env.prod (or /srv/clm/prod/compose/.env on server) from 13-secrets-catalog keys — docker-compose.prod.yml already exists
    status: completed
  - id: deploy-server
    content: SCP weapon-prime/hosting + cable to /srv/clm/prod/compose on weapon-x; docker compose up postgres + minio
    status: completed
  - id: migrate-db
    content: Install dotnet-sdk-9.0 on weapon-x if needed; run CableMigrate against prod Postgres
    status: completed
  - id: start-cable
    content: Start Cable API on 0.0.0.0:5265 with LAN MinIO PublicBaseUrl; clm-cable-api.service via deploy-lan-test.py; ufw for 5265 and 9000
    status: completed
  - id: apollo-local
    content: In weapon-prime/apollo-redux, set .env.development with VITE_CABLE_BASE_URL=http://192.168.40.186:5265; npm run dev on Windows
    status: completed
  - id: smoke-test
    content: Run health, login, events, MinIO poster, Apollo UI, and Mercury live ingest (Docker Playwright on weapon-x)
    status: completed
  - id: mercury-deploy
    content: SCP mercury_redux to weapon-x; run scrapes via Playwright Docker (Ubuntu 26.04 has no native Chromium support)
    status: completed
  - id: mercury-scheduler
    content: Document Docker-based Mercury timer on weapon-x (systemd + run-mercury-docker.sh)
    status: completed
isProject: false
---

# LAN Testing Environment Plan

## Repository layout

| Path | Role |
|------|------|
| **`C:\Users\tbeng\Desktop\weapon-prime`** | **Monorepo** — GitHub [`VABIII/weapon-prime`](https://github.com/VABIII/weapon-prime), default branch **`dev`** |
| [`docs/`](README.md) | Platform documentation and runbooks (this repo) |

### What is already in weapon-prime

| Directory | Status |
|-----------|--------|
| [`hosting/docker-compose.prod.yml`](C:/Users/tbeng/Desktop/weapon-prime/hosting/docker-compose.prod.yml) | **Ready** — Postgres + MinIO with `/srv/clm/prod` bind mounts; `cable-api` service commented out |
| [`hosting/`](C:/Users/tbeng/Desktop/weapon-prime/hosting/) | warm-sync scripts, systemd units, clm-host-monitor |
| [`mercury_redux/`](C:/Users/tbeng/Desktop/weapon-prime/mercury_redux/) | **Ready** — full scraper + ingest pipeline |
| [`cable/`](C:/Users/tbeng/Desktop/weapon-prime/cable/) | **Ready** — CableApi, CableDatabase, CableMigrate, local Docker compose |
| [`apollo-redux/`](C:/Users/tbeng/Desktop/weapon-prime/apollo-redux/) | **Ready** — Vite/React frontend |
| [`apollo/`](C:/Users/tbeng/Desktop/weapon-prime/apollo/) | Legacy frontend reference + static assets for apollo-redux |

All paths above are **tracked in the monorepo** (no `.gitmodules`, no separate submodule checkout).

---

## Target architecture

Mirrors prod hybrid layout; Apollo runs on your PC instead of AWS:

```mermaid
flowchart LR
  subgraph internet [Internet]
    venues[Venue websites]
  end
  subgraph windows [Windows_PC]
    apollo[apollo_redux_5173]
  end
  subgraph weaponx [weapon_x_192.168.40.186]
    mercury[mercury_Playwright_Docker]
    cable[clm_cable_api_5265]
    docker[Docker_Postgres_MinIO]
  end
  venues -->|"HTTPS scrape"| mercury
  mercury -->|"localhost ingest"| cable
  mercury -->|"localhost posters"| docker
  cable --> docker
  apollo -->|"LAN :5265 API"| cable
  apollo -->|"LAN :9000 posters"| docker
```

| Component | Where | Notes |
|-----------|-------|-------|
| apollo-redux | Windows (`start-apollo-dev.ps1` or `npm run dev`, port 5173) | [06-apollo-redux-build-and-deploy.md](Runbooks/06-apollo-redux-build-and-deploy.md) |
| PostgreSQL | weapon-x Docker | Data dir: `/srv/clm/prod/postgres` |
| MinIO | weapon-x Docker | Data dir: `/srv/clm/prod/minio`; `:9000` API, `:9001` console |
| Cable API | weapon-x host — `clm-cable-api.service` | Port **5265** on `0.0.0.0`; env from `cable-api.lan.env` |
| mercury_redux | weapon-x — Playwright Docker | Ubuntu 26.04 has no native Chromium; use `run-mercury-docker.sh` |
| Cisco switch | Out of path | Router → T440 direct |
| Cloudflare Tunnel | Skip | LAN-only testing |

**Prerequisites done:** Part 7.5 (prod/mirror disks) · Part 8 LAN test (**2026-09-04**; snapshot **2026-11-02**)

---

## Phase 0 — Verify workspace (weapon-prime)

On Windows, from `C:\Users\tbeng\Desktop\weapon-prime`:

1. Confirm clone and branch: `git remote -v` shows `VABIII/weapon-prime`; `git branch --show-current` is **`dev`** (or merge latest `dev` before deploy).
2. Confirm monorepo directories exist: `cable/`, `apollo-redux/`, `mercury_redux/`, `hosting/`.
3. Verify locally:
   - `cd cable && dotnet build cable.sln`
   - `cd apollo-redux && npm install && npm run dev`

If `cable/` or `apollo-redux/` is missing, re-clone the repo — there are no git submodules to initialize separately.

---

## Phase 1 — Local config files (weapon-prime)

Create gitignored secrets from templates in [`hosting/config/`](../../hosting/config/):

| Local file | Template |
|------------|----------|
| `hosting/config/.env.prod` | [`.env.prod.example`](../../hosting/config/.env.prod.example) |
| `hosting/config/cable-api.lan.env` | [`cable-api.lan.env.example`](../../hosting/config/cable-api.lan.env.example) |

**`.env.prod`** (uploaded to server as `/srv/clm/prod/compose/.env`):

```text
POSTGRES_USER=vern
POSTGRES_PASSWORD=<strong-password>
POSTGRES_DB=cabledb
MINIO_ROOT_USER=clm_minio
MINIO_ROOT_PASSWORD=<strong-password>
```

**`cable-api.lan.env`** — Cable must use the **LAN IP** for `Minio__PublicBaseUrl` so posters load in the Windows browser. `Minio__SecretKey` must match `MINIO_ROOT_PASSWORD` in `.env.prod`. Full template: [`cable-api.lan.env.example`](../../hosting/config/cable-api.lan.env.example).

Cable runs with `ASPNETCORE_ENVIRONMENT=Development` so DevDataSeeder creates the Mercury service account.

### apollo-redux LAN settings (Windows)

**`apollo-redux/.env.development`** (or let `start-apollo-dev.ps1` create it):

```text
VITE_CABLE_BASE_URL=http://192.168.40.186:5265
VITE_SITE_URL=http://localhost:5173
```

---

## Phase 2 — Deploy Cable + Docker to weapon-x

**Recommended:** automated deploy from Windows:

```powershell
$env:WEAPONX_SSH_PASSWORD = "<your-ssh-password>"
python hosting/scripts/deploy-lan-test.py
```

The script uploads compose + env files, cable source tarball, starts Postgres + MinIO, runs CableMigrate, opens ufw for `:5265` and `:9000`, and installs **`clm-cable-api.service`**.

**Manual alternative** — SCP and SSH ([Connect-WeaponX.ps1](Hosting%20and%20Hardware%20Docs/ssh/Connect-WeaponX.ps1)):

```powershell
$WP = "C:\Users\tbeng\Desktop\weapon-prime"
$DEST = "vabiii@192.168.40.186:/srv/clm/prod/compose"
scp "$WP\hosting\docker-compose.prod.yml" "${DEST}/"
scp "$WP\hosting\config\.env.prod" "${DEST}/.env"
scp "$WP\hosting\config\cable-api.lan.env" "${DEST}/"
scp -r "$WP\cable" "${DEST}/"
```

Target layout on server:

```text
/srv/clm/prod/compose/
  docker-compose.prod.yml
  .env                         # chmod 600
  cable-api.lan.env            # chmod 600
  cable/                       # CableApi, CableMigrate, CableDatabase
  mercury_redux/               # after Phase 2b
```

### Phase 2b — Copy mercury_redux

```powershell
scp -r "$WP\mercury_redux" "vabiii@192.168.40.186:/srv/clm/prod/compose/"
```

On weapon-x, create `mercury_redux/.env` from [`mercury_redux/.env.example`](../../mercury_redux/.env.example) (LAN block). See [05-mercury-scraper-guide.md](Runbooks/05-mercury-scraper-guide.md).

---

## Phase 3 — Verify backend on weapon-x

### 3a. Infrastructure (Postgres + MinIO)

If not using deploy script:

```bash
cd /srv/clm/prod/compose
docker compose -f docker-compose.prod.yml up -d
docker ps
```

Verify:

```bash
docker exec cable-db psql -U vern -d cabledb -c "SELECT 1;"
curl -sf http://localhost:9000/minio/health/live
```

### 3b. Cable API

If using deploy script, **`clm-cable-api.service`** is already installed. Otherwise:

```bash
sudo systemctl status clm-cable-api.service
curl -sf http://127.0.0.1:5265/api/health
```

Manual run (debug only):

```bash
cd /srv/clm/prod/compose/cable
set -a && source ../cable-api.lan.env && set +a
ASPNETCORE_URLS=http://0.0.0.0:5265 dotnet run --project CableApi/CableApi.csproj
```

Cable startup applies public-read policy on `clm-posters` ([07-minio-media-pipeline.md](Runbooks/07-minio-media-pipeline.md)).

### 3c. Mercury live scrape (Playwright Docker)

Ubuntu 26.04 does not support native Playwright Chromium. Use the Docker wrapper:

```bash
chmod +x /srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
docker pull mcr.microsoft.com/playwright:v1.56.0-noble
/srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
```

Expect ~15–20 minutes for all five venues. Do **not** set `NODE_ENV=development` in Mercury `.env`.

---

## Phase 4 — LAN firewall (weapon-x)

`deploy-lan-test.py` adds these rules. Manual equivalent:

```bash
sudo ufw allow from 192.168.40.0/24 to any port 5265 proto tcp comment 'Cable API LAN'
sudo ufw allow from 192.168.40.0/24 to any port 9000 proto tcp comment 'MinIO API LAN'
sudo ufw status
```

Do **not** port-forward these on the router. Reserve `192.168.40.186` for server MAC `f4:ee:08:1b:2e:08` in router DHCP.

---

## Phase 5 — Run apollo-redux on Windows

```powershell
cd C:\Users\tbeng\Desktop\weapon-prime
.\hosting\scripts\start-apollo-dev.ps1
```

Or manually:

```powershell
cd C:\Users\tbeng\Desktop\weapon-prime\apollo-redux
npm install
npm run dev
```

Open `http://localhost:5173` — browser calls weapon-x for API and poster images.

---

## Phase 6 — Smoke tests (from Windows)

| # | Test | Command / action | Expected |
|---|------|------------------|----------|
| 1 | Server reachable | `ping 192.168.40.186` | Replies |
| 2 | API health | `curl.exe http://192.168.40.186:5265/api/health` | `{"status":"ok"}` |
| 3 | Login | POST `/api/auth/login` — creds from [00-replication-index.md](Runbooks/00-replication-index.md) | JWT returned |
| 4 | Public read | GET `/api/events` | Non-empty array after Mercury scrape |
| 5 | MinIO poster | `curl.exe -I http://192.168.40.186:9000/clm-posters/<key>` | 200 not 403 |
| 6 | Apollo UI | Home/venues load; posters render | Events + images visible |
| 7 | Mercury re-scrape | SSH: `run-mercury-docker.sh` | `created=` / `updated=` in logs |

---

## Phase 7 — Persist and defer

**Done (2026-09-04; unchanged at snapshot 2026-11-02):**

- `clm-cable-api.service` on weapon-x
- Part 8 marked in [Hosting README](Hosting%20and%20Hardware%20Docs/README.md)

**Optional (requires sudo on weapon-x):**

```bash
sudo cp /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.service /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now mercury-scrape.timer
```

**Defer:** Cloudflare Tunnel, warm mirror sync, clm-host-monitor install, off-site backups, Cisco switch, AWS Apollo CDN.

---

## Troubleshooting

| Symptom | Likely fix |
|---------|------------|
| `cable/` or `apollo-redux/` missing | Re-clone `VABIII/weapon-prime` on branch `dev` |
| Connection refused on 5265 from PC | `sudo systemctl status clm-cable-api`; check ufw |
| Posters 403 | Restart Cable; check `Minio__PublicBaseUrl` is LAN IP not `localhost` |
| Apollo loads, no events | Run `run-mercury-docker.sh`; verify migrations ran |
| `POSTGRES_PASSWORD:?set POSTGRES_PASSWORD` | `.env` missing next to compose file on server |
| Playwright fails on weapon-x host | Use Docker wrapper — native Chromium unsupported on Ubuntu 26.04 |
| Windows `npm` / sharp errors | Use `start-apollo-dev.ps1` (Windows Node); do not use WSL npm shim for Mercury |

---

## Estimated effort (fresh deploy)

| Phase | Time |
|-------|------|
| 0 — Verify workspace | 5–15 min |
| 1 — Config files | 10 min |
| 2–3 — deploy-lan-test.py + Mercury Docker scrape | 45–90 min |
| 4–6 — Apollo + smoke tests | 15–30 min |

**Total: ~1.5–2.5 hours** with a current `dev` clone.
