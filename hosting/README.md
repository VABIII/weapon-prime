# Hosting — T440 production artifacts

Server-side scripts, systemd units, and tools for the PowerEdge T440.

**Documentation:** [Project Docs/Hosting and Hardware Docs](../Project%20Docs/Hosting%20and%20Hardware%20Docs/README.md)

| Path | Purpose |
|------|---------|
| `docker-compose.prod.yml` | Production Compose with `/srv/clm/prod` bind mounts |
| `scripts/warm-sync.sh` | 15-minute prod → mirror sync |
| `systemd/` | `clm-warm-sync` timer + `clm-host-monitor` service |
| `config/warm-sync.env.example` | Environment template for warm sync |
| `clm-host-monitor/` | .NET 9 health monitor (port 5080 LAN) |

## Quick deploy (after Ubuntu install)

See [runbooks/00-dell-drivers-and-firmware.md](../Project%20Docs/Hosting%20and%20Hardware%20Docs/runbooks/00-dell-drivers-and-firmware.md) for PERC CLI install before host monitor.

```bash
sudo cp scripts/warm-sync.sh /usr/local/bin/clm-warm-sync.sh && sudo chmod +x /usr/local/bin/clm-warm-sync.sh
sudo mkdir -p /etc/clm && sudo cp config/warm-sync.env.example /etc/clm/warm-sync.env
sudo cp systemd/clm-warm-sync.service systemd/clm-warm-sync.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now clm-warm-sync.timer
```
