# Hosting and Hardware Docs

**Canonical home** for PowerEdge T440 server bring-up, Cisco 3560-CX LAN, disk layout, Ubuntu ops, mirror sync, and the CLM host health monitor.

Platform-level hosting decisions remain in [06-hosting-and-operations](../Synthesized/06-hosting-and-operations.md). This folder is where you execute them.

## Hardware summary

| Device | Model | Role |
|--------|-------|------|
| Server | Dell EMC **PowerEdge T440** | Ubuntu 26.04 LTS; Docker (Postgres + MinIO); Cable API via systemd on weapon-x |
| Switch | Cisco **Catalyst 3560-CX** (`WS-C3560CX-8PC-S`) | LAN access, PoE, server uplink |

## Decisions locked in

- **OS:** Ubuntu Server **26.04 LTS** (installed 2026-08-26; docs originally specified 24.04)
- **Drives in scope:** **5× 1 TB** SATA (6th bay empty)
- **Mirror mode (MVP):** **Warm sync** every 15 minutes (upgrade path to hot documented)
- **Linux audience:** Beginner-first — assumes Windows background, no prior Linux

## Reading order

| Step | Doc | When |
|------|-----|------|
| 1 | [00-hardware-inventory.md](00-hardware-inventory.md) | Fill in during first boot / iDRAC review |
| 2 | [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md) | **UEFI0116**, PERC ID, Dell downloads — before PERC/OS |
| 3 | [01-disk-layout-perc-raid.md](01-disk-layout-perc-raid.md) | Before creating PERC virtual disks |
| 4 | [runbooks/01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md) | At the server with keyboard/monitor |
| 5 | [02-ubuntu-install-and-drivers.md](02-ubuntu-install-and-drivers.md) | Parts 1–7.5 **done**; **Part 8 LAN test live** (completed 2026-09-04; snapshot 2026-11-02) |
| 6 | [03-linux-basics-for-windows-users.md](03-linux-basics-for-windows-users.md) + [ssh/](ssh/README.md) | SSH from Windows |
| 7 | [04-mirror-strategies.md](04-mirror-strategies.md) | Before enabling warm sync |
| 8 | [05-clm-host-monitor.md](05-clm-host-monitor.md) | After Docker stack is running |
| 9 | [06-clm-admin-server.md](06-clm-admin-server.md) | **Day-to-day ops** — start/stop, URLs, credentials index |
| 10 | [runbooks/02-failover-prod-to-mirror.md](runbooks/02-failover-prod-to-mirror.md) | After first successful warm sync |
| 11 | [runbooks/03-restore-from-backup.md](runbooks/03-restore-from-backup.md) | Monthly restore drill |

## Repo artifacts (install on T440 after OS)

| Path | Purpose |
|------|---------|
| [ssh/](ssh/) | Windows SSH scripts + `weapon-x.host.json` (LAN admin) |
| [`hosting/scripts/warm-sync.sh`](../../hosting/scripts/warm-sync.sh) | Prod → mirror sync (Postgres dump + MinIO mirror) |
| [`hosting/systemd/`](../../hosting/systemd/) | `systemd` timer for warm sync |
| [`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml) | Production Compose with `/srv/clm/prod` bind mounts |
| [`hosting/clm-host-monitor/`](../../hosting/clm-host-monitor/) | Custom health monitor (.NET 9) |

## Power and cost (personal hosting)

Rough estimates at **$0.15/kWh**, server on 24/7:

| Component | Typical draw | ~Annual cost |
|-----------|--------------|--------------|
| T440 idle | 80–120 W | $105–157 |
| T440 under load | 150–250 W | (same box; spikes during transcode/backup) |
| Mirror HDD pair (always spun) | +10–15 W | +$13–20 |
| Cold mirror with spin-down | +5–10 W avg | +$5–10 |

**Takeaway:** Mirror mode (cold vs warm vs hot) barely changes the power bill compared to keeping the T440 running. Use **BIOS balanced power profile** and disable unused services for meaningful savings.

## Status (2026-11-02)

Authoritative snapshot. **weapon-x unchanged** since Part 8 (**2026-09-04**).

**weapon-x LAN test stack is live:** Postgres + MinIO (Docker), Cable API on `:5265`, Mercury ingest via Playwright Docker (~207 events). Apollo-redux runs on Windows pointing at `192.168.40.186`. See [lan_backend_test_env plan](../lan_backend_test_env_b116c45a.plan.md).

**Access:** SSH `ssh vabiii@192.168.40.186` · Cockpit `https://192.168.40.186:9090` · helpers in [ssh/](ssh/README.md) · **Start/stop:** [06-clm-admin-server.md](06-clm-admin-server.md)

| Phase | Status |
|-------|--------|
| UEFI0116 / PERC H750 arrays | **Done** 2026-08-25 |
| Ubuntu Server 26.04 LTS on VD_OS | **Done** 2026-08-26 (air-gapped install; custom `/` + `/boot/efi`; hostname **weapon-x**) |
| First login / NIC confirmed | **Done** 2026-08-29 — user **vabiii**, NIC **eno1** |
| First network test (router, no switch) | **Done** 2026-08-29 — **192.168.40.186**, SSH from Windows |
| `apt upgrade` + kernel reboot | **Done** 2026-08-29 — **7.0.0-30-generic** active |
| CLM `/srv/clm` paths | **Done** 2026-08-29 |
| Part 5 Dell / PERC tools | **Done** 2026-08-29 — perccli, smartmontools |
| Part 6 Docker + ufw + fail2ban | **Done** 2026-08-29 — verified |
| Part 7 Cockpit | **Done** 2026-08-29 — login verified |
| Format/mount prod & mirror VDs (Part 7.5) | **Done** 2026-08-31 — ext4 on `sdb`/`sdc`, fstab, subdirs |
| Part 8 CLM stack deploy (LAN test) | **Done** 2026-09-04 — Postgres, MinIO, Cable, Mercury Docker |
| Cisco 3560-CX in path | Later — after NIC/DHCP proven |
| Warm mirror sync | Scripts in repo; deploy after stack live |
| CLM host monitor | Scaffold in repo |
| Cloudflare tunnel | [Runbook 11](../Runbooks/11-cisco-switch-and-cloudflare-public-edge.md) |
| Off-site encrypted backup | Follow-up after local stack stable |

### Session 2026-08-29 — Parts 3–7 (network through Cockpit)

- **Part 3:** netplan `dhcp4: true` on **`eno1`** → **`192.168.40.186`**; ping + SSH from Windows verified.
- **Part 4:** `apt upgrade` (144 packages); kernel **7.0.0-30-generic**; **`/srv/clm`** directory tree created.
- **Part 5:** `smartmontools` + **perccli 007.1623**; PERC H750 FW **5.160.02-3530**; all VDs **Optimal**.
- **Part 6:** Docker **29.1.3**, compose **2.40.3**, fail2ban, restic; **ufw active** (SSH + Cockpit 9090).
- **Part 7:** Cockpit **360**; browser login verified at `:9090`.

### Session 2026-08-31 — Part 7.5 (data disks)

- **Format:** `mkfs.ext4` on **`/dev/sdb`** (`clm-prod`) and **`/dev/sdc`** (`clm-mirror`).
- **fstab:** UUID **`8faddce3-7f37-4cd3-a4b3-d4e60cc7b13a`** → `/srv/clm/prod`; **`100af355-c42c-4162-af0b-f03addaa23f0`** → `/srv/clm/mirror`.
- **Mount:** `sudo mount -a` + `systemctl daemon-reload`; **~916 GB** per volume.
- **Subdirs:** `postgres`, `minio`, `compose` (prod); `pg`, `minio` (mirror); owned by **`vabiii`**.

### Session 2026-08-26 — Ubuntu install

- First attempt used **entire disk**; **reinstalled** with **custom storage**.
- **`/`** (ext4) and **`/boot/efi`** on **VD_OS** only. VD_Prod and VD_Mirror left unused.
- ISO: **`ubuntu-26.04-live-server-amd64.iso`** (26.04 LTS). Original docs targeted 24.04. Installer **network skipped** — server **air-gapped** (no Ethernet).
- Hostname **`weapon-x`**, user **`vabiii`**, OpenSSH installed during setup (usable once a cable and IP exist).
- First boot: `cloud-init` SSH-key log can cover the `login:` prompt — press **Enter**, sign in with the installer username.

### Session 2026-08-25 — PERC / UEFI0116

- Confirmed **Service Tag `1D1KXP3`**, BIOS **2.13.3**, RAID = **PERC H750 Adapter (Slot 4)**, **BBU present**, **5 physical disks**.
- **Ctrl+R does nothing** on this controller — H750 uses **HII** (Driver Health Manager / F2 Device Settings), not legacy PERC BIOS.
- Driver Health listed `BROADCOM EFI SAS Driver PERC H750 Adapter` — **Configuration Required**.
- Critical message: **offline/missing virtual drives with preserved cache**. **Manage Preserved Cache** was **not** in Advanced Controller Management (option hidden when no cache to manage).
- **Configuration Management** initially only showed **Convert to Non-RAID Disk** and **Clear Configuration** (Create Virtual Disk hidden until stale config cleared).
- Ran **Clear Configuration**; **Create Virtual Disk** appeared.
- Created **VD_OS** (RAID 0, 1 disk, set as PERC boot device), **VD_Prod** (RAID 1, 2 disks), **VD_Mirror** (RAID 1, 2 disks).
- Exited System Setup and saved. Reboot: **UEFI0116 gone**.
- Boot then failed with **no OS** (expected): leftover **Windows Boot Manager**, optical, PXE. Empty VDs — Ubuntu not installed yet. Ignore Windows Boot Manager until after Ubuntu; remove it later in F2 Boot Settings if desired.

## Related docs

- [06-hosting-and-operations](../Synthesized/06-hosting-and-operations.md) — hybrid AWS + T440 architecture
- [05-media-and-storage](../Synthesized/05-media-and-storage.md) — MinIO paths and tiers
- [13-secrets-catalog](../Synthesized/13-secrets-catalog.md) — Infisical keys for prod
