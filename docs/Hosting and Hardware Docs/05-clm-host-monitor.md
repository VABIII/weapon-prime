# 05 — CLM Host Monitor

Custom health monitor for the T440 — disk space, Docker containers, Cable API, mirror sync age, backup freshness, and RAID CLI visibility.

**Source:** [`hosting/clm-host-monitor/`](../../hosting/clm-host-monitor/)

**Prerequisite:** Install **perccli** or **storcli64** per [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md) Part 6 (otherwise RAID check shows Warn).

## What it checks

| Check | Source | Fail/Warn threshold |
|-------|--------|---------------------|
| Mount free space | `/`, `/srv/clm/*` | Warn >80% used; Fail >90% |
| Cable API | `GET /health` | Warn if unreachable (API may not be containerized yet) |
| Mirror sync age | `/srv/clm/mirror/last_sync.json` | Warn if older than 30 min or `success: false` |
| Restic repo | `/srv/clm/backups/restic` | Warn if no files or newest >48 h |
| Docker containers | `docker inspect` | Fail if not `running` |
| RAID controller | `perccli` or `storcli64` | Warn if CLI missing or error |

## Output

| Output | Path |
|--------|------|
| Latest JSON report | `/srv/clm/health/latest.json` |
| Timestamped reports | `/srv/clm/health/report_*.json` |
| HTTP JSON | `http://<server-ip>:5080/health` |
| Simple HTML | `http://<server-ip>:5080/health/ui` |

**LAN only** — do not expose port 5080 via Cloudflare.

## Build (on dev machine or T440)

```bash
cd hosting/clm-host-monitor
dotnet publish -c Release -o ./publish
```

## Install on T440

```bash
sudo mkdir -p /opt/clm-host-monitor
sudo cp -r publish/* /opt/clm-host-monitor/
sudo cp hosting/systemd/clm-host-monitor.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now clm-host-monitor.service
```

Edit `appsettings.json` on server if paths differ.

## Firewall

```bash
sudo ufw allow from 192.168.0.0/16 to any port 5080 proto tcp
```

Adjust CIDR to your LAN.

## Verify

```bash
curl -s http://localhost:5080/health | jq .
systemctl status clm-host-monitor.service
```

## Configuration reference

See [`appsettings.json`](../../hosting/clm-host-monitor/appsettings.json):

- `MaxSyncAgeMinutes` — align with warm sync timer (15 min sync → 30 min warn is reasonable)
- `DockerContainers` — add/remove as stack grows
- `CableHealthUrl` — update when API port changes

## Future enhancements (not MVP)

- Email/Slack alerts on Fail status
- iDRAC API integration
- SMART disk attributes via `smartctl`
- UPS shutdown hook

## Related

- [04-mirror-strategies.md](04-mirror-strategies.md)
- [03-linux-basics-for-windows-users.md](03-linux-basics-for-windows-users.md)
