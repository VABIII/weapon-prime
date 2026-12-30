# 02 — Ubuntu Install and Drivers

Bring-up sequence for **Ubuntu Server 26.04 LTS** on the PowerEdge T440.

**Read first:** [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md) — UEFI0116, PERC identification, Dell downloads, what is required before vs after install.

Complete [runbooks/01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md) (PERC virtual disks) before booting the Ubuntu USB. **PERC done 2026-08-25. Ubuntu 26.04 on VD_OS done 2026-08-26. Parts 1–7.5 done 2026-08-31. Part 8 LAN test done 2026-09-04** (snapshot **2026-11-02**). See [LAN test plan](../lan_backend_test_env_b116c45a.plan.md).

**This server:** hostname **`weapon-x`**, user **`vabiii`**, onboard NIC **`eno1`** (confirmed at first login 2026-08-29).

## Prerequisites

- PERC virtual disks created per [01-disk-layout-perc-raid.md](01-disk-layout-perc-raid.md) — **done 2026-08-25**
- **UEFI0116** cleared — **done 2026-08-25**
- Ubuntu Server 26.04 LTS USB installer (`ubuntu-26.04-live-server-amd64.iso`) — **installed 2026-08-26**
- Monitor + keyboard on T440 (or iDRAC virtual console)
- Ethernet: **first test = T440 → router only** (no Cisco switch). Switch comes later.

## Part 1 — Fix UEFI0116 (summary) — completed

Full detail: [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md).

If UEFI0116 returns:

1. Driver Health Manager → yellow **PERC H750** line (do not Finish first).
2. H750 HII — **not Ctrl+R**. Clear Configuration if Create Virtual Disk is missing; recreate VDs per [01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md).
3. **F10** firmware update only if Driver Health still fails after VDs exist.

## Part 2 — Install Ubuntu Server 26.04 LTS — completed 2026-08-26

Dell **F11** → **One-shot UEFI Boot Menu** → installer media (USB or Rufus-imaged external HDD). Rear ports preferred.

**This install:**

- ISO: **`ubuntu-26.04-live-server-amd64.iso`** (26.04 LTS; original docs targeted [24.04](https://ubuntu.com/download/server)).
- **Air-gapped:** skip Network configuration (no DHCP/static). Continue without a network. Mirror: default is fine offline.
- **Custom storage** (second attempt after an “entire disk” first try): **`/boot/efi`** + **`/`** (ext4) on **VD_OS** only. Do not format VD_Prod / VD_Mirror. **Done** stays grey until `/` is mounted.
- Do not install onto the installer USB.
- Enable **OpenSSH**. Hostname **`weapon-x`**, user **`vabiii`** — recorded in [00-hardware-inventory.md](00-hardware-inventory.md).

After reboot, `cloud-init` may print SSH keys over `login:` — press **Enter**, then sign in.

## Part 3 — First internet test (direct to router) — completed 2026-08-29

**Goal:** prove the T440 NIC, cable, and DHCP work **without** the Cisco 3560-CX.

### Cabling

1. Power the server off or leave it running — either is fine.
2. Ethernet: **router LAN port** → **T440 onboard NIC** (rear RJ-45, not iDRAC dedicated port if you can tell them apart; onboard LAN is usually next to USB).
3. **Do not** put the 3560-CX in between.
4. Use a known-good patch cable.

```
Internet → home router → Ethernet → T440
```

### Enable DHCP (air-gapped install)

**This server (2026-08-29):** installer left `/etc/netplan/00-installer-config.yaml` with interface names only (no `dhcp4`). Added `dhcp4: true` under **`eno1`**, then `sudo netplan apply` → **`192.168.40.186`**.

**General steps** (air-gapped install often has minimal netplan):

At the server console after login:

```bash
ip link
ls /etc/netplan/
```

If netplan is empty or the NIC shows `state DOWN`:

```bash
ip link
```

Note the Ethernet name (`eno1`, `enp3s0f0`, etc. — not `lo`). **This server uses `eno1`.**

**Option A — edit installer file** (what we did):

```bash
sudo nano /etc/netplan/00-installer-config.yaml
```

Add `dhcp4: true` under the `eno1:` block (keep existing `match` / `set-name` lines).

**Option B — new DHCP file**:

```bash
sudo nano /etc/netplan/01-dhcp.yaml
```

Contents (use `eno1` on this T440; replace if your interface name differs):

```yaml
network:
  version: 2
  ethernets:
    eno1:
      dhcp4: true
```

Then:

```bash
sudo chmod 600 /etc/netplan/01-dhcp.yaml
sudo netplan apply
ip a
ping -c 3 8.8.8.8
ping -c 3 ubuntu.com
```

Recorded: **192.168.40.186** in [00-hardware-inventory.md](00-hardware-inventory.md).

### From Windows (same router LAN)

```powershell
ssh vabiii@192.168.40.186
```

Or use the helper script:

```powershell
cd "C:\Users\tbeng\Desktop\weapon-prime\docs\Hosting and Hardware Docs\ssh"
.\Connect-WeaponX.ps1
```

See [03-linux-basics-for-windows-users.md](03-linux-basics-for-windows-users.md) and [ssh/](ssh/README.md) (PowerShell helpers).

### After this test passes

- `sudo apt update && sudo apt upgrade -y` (Part 4)
- Later: move the cable to **Router → Cisco 3560-CX → T440** and confirm DHCP still works.

## Part 4 — First boot packages (needs internet) — completed 2026-08-29

### System updates — done 2026-08-29

Use **`apt upgrade`**, not bare `upgrade`:

```bash
sudo apt update && sudo apt upgrade -y
```

**This server:** 144 packages upgraded (incl. kernel **7.0.0-14 → 7.0.0-30**). Two packages held for phasing (`python3-software-properties`, `software-properties-common`) — normal; they will arrive later.

Optional cleanup:

```bash
sudo apt autoremove -y
```

**Reboot — done 2026-08-29.** Kernel confirmed: `uname -r` → **7.0.0-30-generic**.

```bash
sudo reboot   # already done
uname -r      # 7.0.0-30-generic
```

### CLM paths — done 2026-08-29

**This server:** `/srv/clm/{prod,mirror,backups,health,...}` mount points created 2026-08-29 on VD_OS; **prod/mirror data volumes mounted 2026-08-31** (Part 7.5).

```bash
sudo mkdir -p /srv/clm/{prod,mirror,backups,health,prod/postgres,prod/minio,prod/compose,mirror/pg,mirror/minio}
sudo chown -R $USER:$USER /srv/clm
```

After Part 7.5, app subdirs on the **mounted** prod/mirror VDs were recreated with `sudo mkdir` + `sudo chown` (fresh ext4 roots are owned by root).

## Part 5 — Dell drivers and RAID tools (post-install) — completed 2026-08-29

Full download workflow: [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md) Part 6.

**This server:**

- `smartmontools` installed; SMART via PERC works (`sudo smartctl -a -d megaraid,0 /dev/sda` and `,2`).
- **perccli 007.1623.0000.0000** installed from LAN copy (Dell direct URLs returned 403 from server).
- Verified: `sudo perccli /c0 show` and `sudo perccli /c0/vall show` — **PERC H750**, FW **5.160.02-3530**, all 3 VDs **Optimal** (VD_OS RAID0 → `/dev/sda`; VD_Prod RAID1 → `/dev/sdb`; VD_Mirror RAID1 → `/dev/sdc`), BBU **Optimal**.

**Optional later:** upgrade to perccli **7.3208** (driver **5M4HP**) from Dell Support if needed — 7.1623 works on this H750.

**Optional OpenManage (OMSA):** skip for MVP.

## Part 6 — Docker and base packages — completed 2026-08-29

**This server:**

- Installed: **docker.io 29.1.3**, **docker-compose-v2 2.40.3**, **fail2ban 1.1.0**, **restic 0.18.1**, **ufw**, curl, jq, git.
- `vabiii` added to **`docker`** group (`sudo usermod -aG docker $USER`).
- Services enabled: `docker`, `containerd`, `fail2ban`.
- **Verified 2026-08-29:** `docker ps` works without sudo; **ufw active** — **OpenSSH** + **9090/tcp** allowed (v4 + v6).

## Part 7 — Optional Cockpit (web UI) — completed 2026-08-29

**This server:**

- **Cockpit 360** installed (`cockpit`, `cockpit-storaged`, `cockpit-networkmanager`, etc.).
- **`sudo ufw allow 9090/tcp`** — rule added (IPv4 + IPv6).
- **Verified 2026-08-29:** login at **`https://192.168.40.186:9090`** as **`vabiii`** (self-signed cert — use Advanced → Proceed on first visit).

**Note:** Cockpit install pulled in **NetworkManager**; this server still uses **netplan** on **`eno1`**. Use Cockpit for monitoring; avoid changing network settings unless you know the impact.

## Part 7.5 — Format and mount data disks — completed 2026-08-31

**Prerequisite:** Parts 5–7 complete. **Required before Part 8** — the CLM stack bind-mounts Postgres and MinIO under `/srv/clm/prod`.

**This server:**

| Device | PERC VD | RAID | Mount | Status |
|--------|---------|------|-------|--------|
| `/dev/sda` | VD_OS | RAID 0 | `/` | Ubuntu (in use) |
| `/dev/sdb` | VD_Prod | RAID 1 | `/srv/clm/prod` | **ext4 `clm-prod`**, mounted |
| `/dev/sdc` | VD_Mirror | RAID 1 | `/srv/clm/mirror` | **ext4 `clm-mirror`**, mounted |

**Verified 2026-08-31:**

- `mkfs.ext4 -L clm-prod /dev/sdb` → UUID **`8faddce3-7f37-4cd3-a4b3-d4e60cc7b13a`**
- `mkfs.ext4 -L clm-mirror /dev/sdc` → UUID **`100af355-c42c-4162-af0b-f03addaa23f0`**
- `/etc/fstab` entries (UUID-based); `sudo mount -a` OK (run `sudo systemctl daemon-reload` if mount hints about stale fstab)
- `df -h`: **~916 GB** per mount, **~869 GB** avail
- Subdirs: `/srv/clm/prod/{postgres,minio,compose}`, `/srv/clm/mirror/{pg,minio}` — created with **`sudo mkdir`**, then **`sudo chown -R vabiii:vabiii`** on prod and mirror

Procedure below (for rebuild or another host):

### 1. Verify block devices

```bash
lsblk -f
sudo perccli /c0/vall show
```

Confirm **`sdb`** = VD_Prod and **`sdc`** = VD_Mirror before formatting. **This destroys all data on those VDs** (expected — they are empty).

### 2. Format

```bash
sudo mkfs.ext4 -L clm-prod   /dev/sdb
sudo mkfs.ext4 -L clm-mirror /dev/sdc
```

### 3. Get UUIDs for fstab

```bash
sudo blkid /dev/sdb /dev/sdc
```

### 4. Add to `/etc/fstab`

Use UUIDs (not `/dev/sdX` names — they can shift):

```fstab
UUID=8faddce3-7f37-4cd3-a4b3-d4e60cc7b13a  /srv/clm/prod    ext4  defaults,noatime  0  2
UUID=100af355-c42c-4162-af0b-f03addaa23f0  /srv/clm/mirror  ext4  defaults,noatime  0  2
```

Edit with `sudo nano /etc/fstab`, paste the two lines, save.

### 5. Mount and verify

```bash
sudo systemctl daemon-reload   # if mount hints about stale fstab
sudo mount -a
df -h /srv/clm/prod /srv/clm/mirror
ls -la /srv/clm/prod /srv/clm/mirror
```

Both should show ~900 GB available (RAID 1 pair of 1 TB disks).

### 6. Ensure subdirectories exist on prod

Fresh ext4 mount roots are **root-owned** — use `sudo` for the first mkdir:

```bash
sudo mkdir -p /srv/clm/prod/{postgres,minio,compose}
sudo mkdir -p /srv/clm/mirror/{pg,minio}
sudo chown -R $USER:$USER /srv/clm/prod /srv/clm/mirror
```

**Cockpit:** Storage tab shows the new mounts after `mount -a`.

## Part 8 — Deploy CLM stack — **LAN test done (2026-09-04; snapshot 2026-11-02, unchanged)**

The LAN test stack is live on **weapon-x**. Canonical procedure: [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) and `python hosting/scripts/deploy-lan-test.py` from Windows.

**What is running:**

1. Docker Compose at `/srv/clm/prod/compose` — Postgres + MinIO
2. `clm-cable-api.service` — Cable API on `:5265` (Development env, `cable-api.lan.env`)
3. `mercury_redux/` — live venue scrapes via Playwright Docker ([05-mercury-scraper-guide.md](../Runbooks/05-mercury-scraper-guide.md))
4. Apollo-redux on Windows → `http://192.168.40.186:5265`

**Config templates (copy locally, do not commit secrets):**

- [`hosting/config/.env.prod.example`](../../hosting/config/.env.prod.example) → `.env.prod`
- [`hosting/config/cable-api.lan.env.example`](../../hosting/config/cable-api.lan.env.example) → `cable-api.lan.env`

**Still deferred (Phase 5 ops):**

1. Warm mirror sync — [04-mirror-strategies.md](04-mirror-strategies.md)
2. CLM host monitor — [05-clm-host-monitor.md](05-clm-host-monitor.md)
3. Cloudflare Tunnel — [Runbook 11](../Runbooks/11-cisco-switch-and-cloudflare-public-edge.md)
4. Optional: `mercury-scrape.timer` for scheduled scrapes (requires sudo on weapon-x)

## Part 9 — SSH from Windows

See [03-linux-basics-for-windows-users.md](03-linux-basics-for-windows-users.md) and [ssh/](ssh/README.md) (PowerShell helpers).

Quick test from PowerShell or Windows Terminal:

```powershell
ssh vabiii@192.168.40.186
```

Or use the helper script:

```powershell
cd "C:\Users\tbeng\Desktop\weapon-prime\docs\Hosting and Hardware Docs\ssh"
.\Connect-WeaponX.ps1
```

## Troubleshooting

| Symptom | Action |
|---------|--------|
| UEFI0116 returns | [00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md) — Driver Health + PERC VDs + firmware |
| Ubuntu installer only sees one disk | PERC VDs not created — [01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md) |
| Ubuntu installer sees no disks | PERC VDs missing or boot mode wrong — driver runbook Part 5 |
| No IP after plugging into router | Air-gapped install — Part 3 netplan DHCP; check cable and NIC vs iDRAC port |
| `ping` IP works, names fail | DNS — still on DHCP; check `resolvectl status` |
| `sudo upgrade`: command not found | Typo — use **`sudo apt upgrade -y`** (needs `apt`) |
| Pending kernel upgrade after apt | Run **`sudo reboot`**, then `uname -r` should match newest installed kernel |

## Related

- [runbooks/00-dell-drivers-and-firmware.md](runbooks/00-dell-drivers-and-firmware.md)
- [03-linux-basics-for-windows-users.md](03-linux-basics-for-windows-users.md)
- [runbooks/01-perc-raid-setup.md](runbooks/01-perc-raid-setup.md)
