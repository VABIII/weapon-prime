# 01 — Disk Layout and PERC RAID

Logical layout for **5× 1 TB** drives on the T440 PERC controller. Assign physical bay numbers in [00-hardware-inventory.md](00-hardware-inventory.md) after PERC UI confirms slot order.

## Virtual disk map

| Virtual disk | Physical drives | RAID level | Usable | Linux mount | Purpose |
|--------------|-----------------|------------|--------|-------------|---------|
| **VD_OS** | 1× 1 TB | Single (RAID 0 or non-RAID) | ~1 TB | `/` (root) | Ubuntu 26.04 |
| **VD_Prod** | 2× 1 TB | **RAID 1** | ~1 TB | `/srv/clm/prod` | Live Postgres, MinIO, compose — **mounted 2026-08-31** (`clm-prod`, UUID `8faddce3-…`) |
| **VD_Mirror** | 2× 1 TB | **RAID 1** | ~1 TB | `/srv/clm/mirror` | Warm-sync replica — **mounted 2026-08-31** (`clm-mirror`, UUID `100af355-…`) |

**6th drive bay:** leave empty for future hot spare or capacity expansion.

## Directory layout on OS disk

VD_OS hosts the OS plus dedicated paths for backups and health data (same physical disk, separate directories):

| Path | Size guidance | Purpose |
|------|---------------|---------|
| `/` | ~50–80 GB for OS | Ubuntu root |
| `/srv/clm/backups` | Remainder of VD_OS | Encrypted restic repos, daily dumps |
| `/srv/clm/health` | Shared with backups | CLM host monitor JSON logs |

Create after install:

```bash
sudo mkdir -p /srv/clm/{prod,mirror,backups,health} && sudo chown -R $USER:$USER /srv/clm
```

## Production data paths (`/srv/clm/prod`)

| Path | Container mount | Service |
|------|-----------------|---------|
| `/srv/clm/prod/postgres` | `/var/lib/postgresql/data` | PostgreSQL |
| `/srv/clm/prod/minio` | `/data` | MinIO |
| `/srv/clm/prod/compose` | — | `docker-compose.prod.yml`, env templates |

See [`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml).

## Mirror paths (`/srv/clm/mirror`)

| Path | Contents |
|------|----------|
| `/srv/clm/mirror/pg/` | Latest `pg_dump` files from warm sync |
| `/srv/clm/mirror/minio/` | MinIO bucket mirror (filesystem copy via `mc mirror`) |
| `/srv/clm/mirror/last_sync.json` | Written by warm sync; read by health monitor |

## Suggested bay assignment (adjust in PERC if needed)

Example mapping — **confirm in PERC before wiping**:

| Bay | VD |
|-----|-----|
| 0 | VD_Prod member 1 |
| 1 | VD_Prod member 2 |
| 2 | VD_Mirror member 1 |
| 3 | VD_Mirror member 2 |
| 4 | VD_OS (standalone) |
| 5–7 | Unused |

## PERC configuration checklist

- [ ] Clear **foreign configs** if drives came from another server
- [ ] Create VD_OS (single disk) — **set as boot VD**
- [ ] Create VD_Prod (RAID 1, 2 disks)
- [ ] Create VD_Mirror (RAID 1, 2 disks)
- [ ] Writeback cache policy: **Write Back with BBU** if battery present; else **Write Through**
- [ ] Enable **disk alerts** in OpenManage / iDRAC if available
- [ ] Record final layout in [00-hardware-inventory.md](00-hardware-inventory.md)

Step-by-step PERC screens → [runbooks/01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md).

UEFI0116 / firmware / Dell downloads → [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md).

**This T440:** PERC **H750** (Slot 4). Enter via Driver Health Manager or F2 Device Settings — **not Ctrl+R**. Arrays created 2026-08-25.

## fstab entries (after install)

Ubuntu installer creates `/` on VD_OS. **weapon-x (2026-08-31):** `/dev/sdb` and `/dev/sdc` are **formatted and mounted** at `/srv/clm/prod` and `/srv/clm/mirror`.

**Canonical procedure:** [02-ubuntu-install-and-drivers.md](02-ubuntu-install-and-drivers.md) **Part 7.5** — format, fstab, mount, verify.

Quick reference:

```bash
# Example — replace UUIDs with output from: sudo blkid /dev/sdb /dev/sdc
# UUID=xxxx  /srv/clm/prod    ext4  defaults,noatime  0  2
# UUID=yyyy  /srv/clm/mirror  ext4  defaults,noatime  0  2
```

Use **ext4** for MVP. On weapon-x:

```bash
sudo mkfs.ext4 -L clm-prod   /dev/sdb
sudo mkfs.ext4 -L clm-mirror /dev/sdc
```

## Caveats

| Topic | Note |
|-------|------|
| OS on single disk | VD_OS failure → reinstall Ubuntu; restore from `/srv/clm/backups` + mirror |
| RAID 1 ≠ backup | Protects one failed drive in a pair; not ransomware, fire, or accidental delete |
| Off-site backup | Still required — see [06-hosting-and-operations](../Synthesized/06-hosting-and-operations.md) |
| 7.2k HDD latency | Acceptable for MVP; Postgres on spinning rust is slower than SSD — monitor query latency |

## Related

- [04-mirror-strategies.md](04-mirror-strategies.md) — cold / warm / hot sync
- [runbooks/02-failover-prod-to-mirror.md](runbooks/02-failover-prod-to-mirror.md)
