# 04 — Mirror Strategies

Cold, warm, and hot mirror paths for the T440 **5-drive layout**. **MVP implementation: warm sync** (15-minute interval).

## Comparison

| Mode | Schedule | RPO (max data loss) | Failover | Extra HDD power |
|------|----------|---------------------|----------|-----------------|
| **Cold** | Nightly ~03:00 | Up to ~24 h | Manual; hours | ~$5–10/yr if mirror disks spin down between jobs |
| **Warm (MVP)** | Every **15 min** | **15 min** | Manual runbook; ~30–90 min | ~$13–20/yr (mirror pair always spun) |
| **Hot** | Continuous | Seconds–minutes | Semi-automated; high ops complexity | ~$13–20/yr + more CPU during writes |

**Power note:** Hot vs warm uses the same spinning drives. The T440 (~80–120 W idle) dominates your bill — see [README.md](README.md#power-and-cost-personal-hosting).

## Architecture (warm sync)

```mermaid
flowchart LR
  prod["/srv/clm/prod"]
  mirror["/srv/clm/mirror"]
  timer["systemd timer 15min"]
  script["warm-sync.sh"]
  health["clm-host-monitor"]
  timer --> script
  script --> prod
  script --> mirror
  script -->|"last_sync.json"| mirror
  health -->|"reads age"| mirror
```

---

## Path A — Cold mirror

**Use when:** minimizing mirror disk activity is more important than RPO (not recommended for production MVP).

### Setup

1. Copy [`hosting/scripts/warm-sync.sh`](../../hosting/scripts/warm-sync.sh) logic into a nightly cron or systemd timer at `03:00`.
2. Optional: spin down mirror VD between jobs (`hdparm -S`) — **slower failover**.

### Schedule

```bash
# /etc/systemd/system/clm-cold-sync.timer — OnCalendar=*-*-* 03:00:00
```

### Failover

→ [runbooks/02-failover-prod-to-mirror.md](runbooks/02-failover-prod-to-mirror.md)

---

## Path B — Warm mirror (implemented)

**Use when:** MVP production — balances near-hot readiness with beginner-friendly ops.

### Repo artifacts

| File | Install to |
|------|------------|
| [`hosting/scripts/warm-sync.sh`](../../hosting/scripts/warm-sync.sh) | `/usr/local/bin/clm-warm-sync.sh` |
| [`hosting/systemd/clm-warm-sync.service`](../../hosting/systemd/clm-warm-sync.service) | `/etc/systemd/system/` |
| [`hosting/systemd/clm-warm-sync.timer`](../../hosting/systemd/clm-warm-sync.timer) | `/etc/systemd/system/` |

### Install on T440

```bash
sudo cp hosting/scripts/warm-sync.sh /usr/local/bin/clm-warm-sync.sh
sudo chmod +x /usr/local/bin/clm-warm-sync.sh
sudo cp hosting/systemd/clm-warm-sync.service hosting/systemd/clm-warm-sync.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now clm-warm-sync.timer
```

### Environment

Create `/etc/clm/warm-sync.env` (root-readable):

```bash
POSTGRES_CONTAINER=cable-db
POSTGRES_USER=vern
POSTGRES_DB=cabledb
MINIO_CONTAINER=cable-minio
MINIO_ALIAS=local
MINIO_BUCKET=clm-posters
PROD_MINIO_PATH=/srv/clm/prod/minio
MIRROR_PG_PATH=/srv/clm/mirror/pg
MIRROR_MINIO_PATH=/srv/clm/mirror/minio
SYNC_STATUS_FILE=/srv/clm/mirror/last_sync.json
```

### Verify

```bash
sudo systemctl start clm-warm-sync.service
cat /srv/clm/mirror/last_sync.json
journalctl -u clm-warm-sync.service -n 30 --no-pager
```

### What each cycle does

1. `pg_dump -Fc` from Postgres container → `/srv/clm/mirror/pg/cabledb_TIMESTAMP.dump`
2. Prune dumps older than 7 days
3. `rsync` MinIO data directory prod → mirror (or `mc mirror` if MinIO client configured)
4. Write `last_sync.json` with timestamps and file counts

### Failover

→ [runbooks/02-failover-prod-to-mirror.md](runbooks/02-failover-prod-to-mirror.md)

---

## Path C — Hot mirror (upgrade path)

**Use when:** warm sync RPO is insufficient and you have passed one successful failover drill.

### Postgres streaming replica

1. Run standby Postgres container on mirror paths with `hot_standby=on`.
2. Configure primary `postgresql.conf` for WAL shipping or streaming replication.
3. Failover: `pg_promote()` on standby — document exact steps before enabling.

### MinIO continuous sync

```bash
mc mirror --watch local/clm-posters /srv/clm/mirror/minio/clm-posters
```

Run as dedicated `systemd` service (not timer).

### Upgrade trigger

- Warm sync age frequently exceeds 15 min under load
- Business requirement for **< 1 min** RPO
- You are comfortable with `journalctl`, Docker, and Postgres replication docs

---

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-08-24 | Warm sync MVP | 15 min timer; cold/hot documented |
| 2026-08-24 | rsync for MinIO MVP | Simple; switch to `mc mirror` when MinIO client configured |

## Related

- [01-disk-layout-perc-raid.md](01-disk-layout-perc-raid.md)
- [05-clm-host-monitor.md](05-clm-host-monitor.md)
