# Hosting — T440 production artifacts

Server-side scripts, systemd units, and tools for the PowerEdge T440.

**Documentation:** [Hosting and Hardware Docs](../docs/Hosting%20and%20Hardware%20Docs/README.md) · [Admin server guide](../docs/Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md) · [LAN test plan](../docs/lan_backend_test_env_b116c45a.plan.md)

| Path | Purpose |
|------|---------|
| `docker-compose.prod.yml` | Production Compose with `/srv/clm/prod` bind mounts |
| `config/.env.prod.example` | Docker secrets template → copy to `.env.prod` (gitignored) |
| `config/cable-api.lan.env.example` | Cable API env for weapon-x → copy to `cable-api.lan.env` (gitignored) |
| `scripts/deploy-lan-test.py` | One-shot LAN deploy: Docker, migrate, `clm-cable-api.service`, ufw |
| `scripts/clm-stack-start.sh` | Start Docker + Cable API on weapon-x after shutdown |
| `scripts/clm-stack-stop.sh` | Stop Cable API + Docker on weapon-x |
| `scripts/clm-stack-status.sh` | Health summary on weapon-x |
| `scripts/Start-ClmStack.ps1` | Windows — remote start + optional Apollo |
| `scripts/Stop-ClmStack.ps1` | Windows — stop Apollo + remote stack |
| `scripts/start-apollo-dev.ps1` | Start apollo-redux on Windows against weapon-x LAN API |
| `scripts/warm-sync.sh` | 15-minute prod → mirror sync |
| `systemd/clm-cable-api.service` | Cable API unit (reference; installed by deploy-lan-test.py) |
| `systemd/` | `clm-warm-sync` timer + `clm-host-monitor` service |
| `config/warm-sync.env.example` | Environment template for warm sync |
| `clm-host-monitor/` | .NET 9 health monitor (port 5080 LAN) |

## Day-to-day start / stop

**Full guide:** [06-clm-admin-server.md](../docs/Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md)

```powershell
cd C:\Users\tbeng\Desktop\weapon-prime\hosting\scripts
.\Start-ClmStack.ps1          # weapon-x stack + Apollo
.\Start-ClmStack.ps1 -ServerOnly
.\Stop-ClmStack.ps1           # Apollo + weapon-x stack
```

## LAN test deploy (weapon-x at 192.168.40.186)

Backend on the T440; apollo-redux on your Windows PC. **Status: live** (Part 8 completed 2026-09-04; snapshot **2026-11-02**, stack unchanged).

### Prerequisites (local, gitignored)

```text
hosting/config/.env.prod          # from .env.prod.example
hosting/config/cable-api.lan.env  # from cable-api.lan.env.example
hosting/config/.ssh-deploy      # optional; or set WEAPONX_SSH_PASSWORD
```

### Deploy Cable + Docker infra

```powershell
$env:WEAPONX_SSH_PASSWORD = "<your-ssh-password>"
python hosting/scripts/deploy-lan-test.py
```

Installs: Postgres + MinIO containers, CableMigrate, ufw rules for `:5265` and `:9000`, `clm-cable-api.service`.

### Deploy Mercury (separate step)

Mercury is **not** included in `deploy-lan-test.py`. On weapon-x:

```powershell
scp -r mercury_redux vabiii@192.168.40.186:/srv/clm/prod/compose/
```

Then on weapon-x: copy `.env` (see [05-mercury-scraper-guide](../docs/Runbooks/05-mercury-scraper-guide.md)), run:

```bash
/srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
```

Optional timer: `mercury_redux/systemd/mercury-scrape.timer` (requires sudo).

## Warm sync (after public prod)

```bash
sudo cp scripts/warm-sync.sh /usr/local/bin/clm-warm-sync.sh && sudo chmod +x /usr/local/bin/clm-warm-sync.sh
sudo mkdir -p /etc/clm && sudo cp config/warm-sync.env.example /etc/clm/warm-sync.env
sudo cp systemd/clm-warm-sync.service systemd/clm-warm-sync.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now clm-warm-sync.timer
```

See [runbooks/00-dell-drivers-and-firmware.md](../docs/Hosting%20and%20Hardware%20Docs/runbooks/00-dell-drivers-and-firmware.md) for PERC CLI install before host monitor.
