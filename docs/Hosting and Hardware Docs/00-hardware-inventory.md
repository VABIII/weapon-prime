# 00 — Hardware Inventory

Fill this in during first bring-up. Keep serial numbers and IPs here — not in git secrets.

## PowerEdge T440

| Field | Value |
|-------|-------|
| Model | Dell EMC PowerEdge **T440** |
| Service tag | **1D1KXP3** |
| Express service code | _fill_ |
| BIOS version | **2.13.3** |
| iDRAC IP | _fill after network config_ |
| iDRAC firmware | _fill_ |
| Hostname | **weapon-x** |
| OS | **Ubuntu Server 26.04 LTS** (installed from `ubuntu-26.04-live-server-amd64.iso`; docs originally targeted 24.04) |
| Admin user | **vabiii** (OpenSSH enabled at install) |
| Onboard NIC | **eno1** (rear RJ-45; not iDRAC); MAC **`f4:ee:08:1b:2e:08`** |
| LAN IP (DHCP) | **`192.168.40.186/24`** (assigned 2026-08-29; reserve MAC in router for stable IP) |
| Network | **Router → T440 `eno1` direct** (Cisco switch **not** in path). Netplan: `dhcp4: true` on `eno1` in `/etc/netplan/00-installer-config.yaml` |
| SSH | **`vabiii@192.168.40.186`** — verified from Windows 2026-08-29. Helpers → [ssh/](ssh/README.md) |
| CLM data paths | **`/srv/clm`** — prod/mirror **mounted on VD_Prod/VD_Mirror** (2026-08-31); backups/health on VD_OS |
| Docker | **docker.io 29.1.3** + **docker-compose-v2 2.40.3** — installed 2026-08-29 |
| Firewall | **ufw active** — OpenSSH + Cockpit **9090/tcp** (verified 2026-08-29) |
| Web admin | **Cockpit 360** — `https://192.168.40.186:9090` (login verified 2026-08-29) |
| Kernel | **7.0.0-30-generic** — active after reboot **2026-08-29** |
| CPU | _fill from System Setup / iDRAC_ |
| RAM | 32 GB |
| RAID controller | **PERC H750 Adapter**, Slot 4 (Broadcom EFI SAS Driver) |
| PERC firmware | **5.160.02-3530** (FW package **52.16.1-4074**; BIOS **7.16.00.0**) |
| PERC CLI tool | **perccli 007.1623.0000.0000** — installed 2026-08-29; `perccli /c0 show` OK |
| BBU / CacheVault | **Yes** (dashboard) |
| PSU | _single / redundant — fill_ |

### Drive bays (5× 1 TB in scope)

| Bay | Size | Model | Serial | Assigned VD | Notes |
|-----|------|-------|--------|-------------|-------|
| 0 | 1 TB | ST1000NX0443 | | **VD_OS** (RAID0) | Bay 64:0 → `/dev/sda` |
| 1 | 1 TB | ST1000NX0443 | | **VD_Prod** (RAID1) | Bay 64:1 → `/dev/sdb` → `/srv/clm/prod` (ext4, mounted 2026-08-31) |
| 2 | 1 TB | ST1000NX0443 | | **VD_Prod** (RAID1) | Bay 64:2 |
| 3 | 1 TB | ST1000NX0443 | | **VD_Mirror** (RAID1) | Bay 64:3 → `/dev/sdc` → `/srv/clm/mirror` (ext4, mounted 2026-08-31) |
| 4 | 1 TB | ST1000NX0443 | | **VD_Mirror** (RAID1) | Bay 64:4 |
| 5 | 1 TB | | | | |
| 6 | — | empty | — | — | Hot-spare candidate |
| 7 | — | empty | — | — | |

Update bay → VD mapping after [01-disk-layout-perc-raid.md](01-disk-layout-perc-raid.md) and PERC setup.

### Boot / health notes

- **UEFI0116 resolved 2026-08-25** after Clear Configuration + three VDs. Full H750 notes → [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md)
- **Do not use Ctrl+R** on this box — H750 has no legacy PERC BIOS key
- Drives were **wiped before receipt**; leftover VD metadata required **Clear Configuration** before Create Virtual Disk appeared
- Leftover **Windows Boot Manager** EFI entry — remove in F2 Boot Settings if it still appears after Ubuntu
- Optical drive present (DVD) — prefer USB for Ubuntu installer
- Part 3 **2026-08-29**: added `dhcp4: true` to `eno1` in netplan; IPv4 **192.168.40.186**; ping + SSH from Windows OK
- Part 4 **2026-08-29**: `apt upgrade` — 144 packages; kernel **7.0.0-30-generic** after reboot; **`/srv/clm`** paths created
- Part 5 **2026-08-29**: `smartmontools` + **perccli 007.1623**; all 3 VDs **Optimal**; BBU **Optimal**
- Part 6 **2026-08-29**: Docker **29.1.3**, compose **2.40.3**, fail2ban, restic; **ufw active**; `docker ps` OK
- Part 7 **2026-08-29**: Cockpit **360**; browser login verified at `:9090`
- Part 7.5 **2026-08-31**: ext4 on **`sdb`/`sdc`**; fstab UUIDs; **`/srv/clm/prod`** + **`/srv/clm/mirror`** mounted; app subdirs created

---

## Cisco Catalyst 3560-CX

| Field | Value |
|-------|-------|
| Model | **WS-C3560CX-8PC-S** (V03) |
| Serial | FOC2246T05S (from label) |
| Mfg date | 2018-11-11 |
| MAC | 70:C9:C6:0E:FA:00 |
| Management IP | _fill if configured_ |
| Server uplink port | _e.g. port 1_ |
| PoE budget | 240 W (ports 1–8) |

### Port plan (MVP)

| Port | Device | Notes |
|------|--------|-------|
| 1 | T440 NIC | Server uplink |
| 2–8 | _spare / AP / camera_ | PoE available |
| 9–10 | _uplink to router_ | |
| 11–12 | SFP | Optional fiber/copper modules |

Console: RJ-45 labeled **CONSOLE**; mini-USB below it.

---

## Network topology (home lab)

**Target (later):**

```
Internet → Router → Cisco 3560-CX → T440
                         ↓
                    PoE devices (future)
```

**Now (direct path — verified 2026-08-29):**

```
Internet → Router LAN port → Ethernet cable → T440 onboard NIC (eno1)
```

Cisco **3560-CX stays out** until you re-test through the switch.

- **WAN edge:** home router + Cloudflare Tunnel (not the Cisco switch)
- **Server admin:** SSH from Windows — `ssh vabiii@192.168.40.186` or [ssh/Connect-WeaponX.ps1](ssh/Connect-WeaponX.ps1)

---

## Purchase / warranty

| Item | Date | Warranty expires | Notes |
|------|------|------------------|-------|
| T440 | | | |
| 3560-CX | | | |

---

## Change log

| Date | Change | Author |
|------|--------|--------|
| 2026-08-24 | Initial inventory template; Pi retired, T440 primary | |
| 2026-08-24 | Added PERC firmware + CLI fields; link to driver runbook | |
| 2026-08-25 | PERC H750 Slot 4; BIOS 2.13.3; BBU yes; VDs created; UEFI0116 cleared | |
| 2026-08-26 | Ubuntu 26.04 on VD_OS (custom `/` + EFI); air-gapped; no installer network | |
| 2026-08-29 | Part 4 complete: apt upgrade, kernel reboot, `/srv/clm` paths | |
| 2026-08-29 | Part 5 complete: perccli 007.1623; PERC H750 FW 5.160.02-3530; VD_OS/Prod/Mirror all Optimal | |
| 2026-08-29 | Part 6 complete: Docker 29.1.3, compose 2.40.3, fail2ban, restic, ufw | |
| 2026-08-29 | Part 6–7 verified: ufw active, docker OK, Cockpit login at :9090 | |
| 2026-08-31 | Docs synced: Parts 1–7.5 complete; Part 8 (CLM stack) next | |
| 2026-08-31 | Part 7.5 complete: ext4 clm-prod/clm-mirror; fstab; prod/mirror subdirs | |
| 2026-09-04 | Part 8 LAN test live: Postgres, MinIO, Cable systemd, Mercury Playwright Docker; ~207 events | |
| 2026-11-02 | Docs snapshot: weapon-x stack unchanged; Phases 0–4 done; Phase 5 next | |