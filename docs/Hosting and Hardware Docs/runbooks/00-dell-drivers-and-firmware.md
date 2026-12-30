# runbooks/00 — Dell Drivers, Firmware, and UEFI0116

Step-by-step for the **PowerEdge T440** before and after Ubuntu install. Written for a **Windows background, no prior Linux** — and for drives that were **already wiped** before you received the server.

**This is not a Windows driver install.** The boot-screen message about “boot drivers” is **UEFI/firmware configuration** on the RAID controller (PERC), not missing `.exe` files on disk.

## What you actually need (summary)

| When | What | Required? |
|------|------|-----------|
| **Before Ubuntu USB boot** | Clear **UEFI0116**; create PERC virtual disks | **Yes** |
| **Before Ubuntu USB boot** | PERC + BIOS **firmware update** | Only if Driver Health Manager or Lifecycle Controller says so |
| **During Ubuntu install** | Extra driver ISO / “Load driver” | **Usually no** — Ubuntu 26.04 (and 24.04) include `megaraid_sas` for PERC virtual disks |
| **After Ubuntu first boot** | `smartmontools`, **perccli** or **storcli** | Recommended for monitoring |
| **After Ubuntu first boot** | Dell **OpenManage** (OMSA) | Optional — web/UI RAID management from Linux |
| **After Ubuntu first boot** | Separate NIC / GPU drivers | **Usually no** for built-in Broadcom/Intel NICs on T440 |

---

## Part 1 — Understand UEFI0116

**Message:** `UEFI0116: One or more boot drivers require configuration changes`

**Common causes on a T440 with wiped drives:**

1. **No boot virtual disk configured** on the PERC (most common on fresh/wiped arrays)
2. PERC or HBA needs a **configuration reset** in Driver Health Manager
3. **Foreign configuration** on drives (metadata from a previous server — safe to clear if disks are empty)
4. **Outdated PERC firmware** (less common; update only if Dell tools recommend it)

**What fixes it most of the time (this chassis: PERC H750):** Driver Health Manager → RAID HII utility → **Clear Configuration** if Create Virtual Disk is missing → create **VD_OS / VD_Prod / VD_Mirror** → set **Select Boot Device** to VD_OS → Dashboard **Finish**.

**Ctrl+R does not work** on PERC H750. Use Driver Health Manager or **F2 → Device Settings**.

→ Detailed PERC steps: [01-perc-raid-setup.md](01-perc-raid-setup.md)

### Driver Health Manager (at the error screen)

1. Power on; when UEFI0116 appears, **press any key** to open **Driver Health Manager**.
2. Do **not** Tab to **Finish** — that returns to UEFI0116 without fixing RAID.
3. Highlight **BROADCOM EFI SAS Driver PERC H750 Adapter** with **arrow keys** → **Enter**.
4. Critical message (“offline or missing virtual drives with preserved cache”): **Enter** to activate **Enter Your Input Here**, press a key, **Enter** to open the H750 utility.
5. Continue in [01-perc-raid-setup.md](01-perc-raid-setup.md). **Finish** on Driver Health Manager only after VDs exist.

This T440 (2026-08-25): device was PERC H750; **Configuration Required** until arrays were created.

### Wiped drives — what to expect in PERC

| PERC shows | Meaning | Action |
|------------|---------|--------|
| All drives **Ready** | Clean disks, no RAID yet | Create VDs per [01-perc-raid-setup.md](01-perc-raid-setup.md) |
| **Foreign configuration** | Leftover PERC metadata (even if data was wiped) | **Clear foreign config** (safe — disks are empty) |
| **Failed / Predictive failure** | Possible bad drive | Note bay in inventory; replace drive before relying on RAID |
| Virtual disks already exist | Previous owner’s layout | **Delete VDs** and recreate CLM layout if you want the 5-drive plan |

---

## Part 2 — Identify hardware (fill inventory)

Do this once at the server or via iDRAC. Record in [00-hardware-inventory.md](../00-hardware-inventory.md).

### Service tag (for Dell downloads)

1. Label on the **back or top** of the T440 pull-out tag, **or**
2. **F2** at boot → System Setup → **System Information** → Service Tag, **or**
3. **F10** Lifecycle Controller → **Hardware Inventory**

Then open: [https://www.dell.com/support/home/en-us](https://www.dell.com/support/home/en-us) → enter **Service Tag** → confirm model shows **PowerEdge T440**.

### RAID controller model

| Method | Steps |
|--------|-------|
| **PERC HII (this T440)** | Driver Health Manager or **F2** → Device Settings → **PERC H750 Adapter** |
| **Legacy PERC BIOS** | **Ctrl+R** — **not present on H750** |
| **Lifecycle Controller** | **F10** → Hardware Inventory → RAID card |

**This chassis:** `RAID controller = PERC H750 Adapter (Slot 4)`.

Other T440 options (not this box): PERC H330, H730, H730P, H740P. Download packages depend on model.

### BIOS version

Seen on boot splash (e.g. **2.13.3**) or **F2** → System Information. Record in inventory.

---

## Part 3 — Firmware updates (before or after Ubuntu)

Use **Lifecycle Controller** for firmware when Driver Health Manager or Dell support recommends it. You can apply critical PERC/BIOS updates **before** Ubuntu if the machine is unstable; otherwise **after** Ubuntu is fine for non-blocking updates.

### Lifecycle Controller path (on-server, no OS)

1. Boot → **F10** (Lifecycle Controller).
2. **Firmware Update** (wording may vary by LC version).
3. Choose **Update packages** from **Dell Repository** (needs Internet via LAN) **or** mount update package from USB if downloaded on Windows first.
4. Apply updates listed for:
   - **RAID Controller Firmware** (PERC)
   - **BIOS** (if offered and you are comfortable)
   - **iDRAC** (optional; only if you use iDRAC)
5. Reboot; re-check UEFI0116 and PERC.

### Download on Windows (when not using LC online update)

1. [Dell Support](https://www.dell.com/support/home/en-us) → your **Service Tag**.
2. **Drivers & Downloads** → **Category: SAS RAID** (or **Firmware**).
3. Filter OS: **BIOS** or **Unified Server Configurator / Lifecycle Controller** for pre-OS updates; **Linux** / **Ubuntu** for post-install tools.
4. Download PERC firmware **`.exe`** (Windows) is for Dell Update Package run from LC/USB — not for running inside Ubuntu.
5. Copy to USB → apply via **F10** Lifecycle Controller.

**Fill when known:**

| Component | Installed version | Latest from Dell | Updated? |
|-----------|-------------------|------------------|----------|
| BIOS | 2.13.3 | | |
| PERC firmware | H750 — _fill_ | | |
| iDRAC | | | |

---

## Part 4 — PERC virtual disks (required before Ubuntu)

Ubuntu does **not** install on raw physical drives in our layout — it installs on **VD_OS**, a PERC virtual disk.

**Order:**

1. Fix UEFI0116 / Driver Health Manager (Part 1)
2. **H750 HII** (not Ctrl+R) → create **VD_OS**, **VD_Prod**, **VD_Mirror** → [01-perc-raid-setup.md](01-perc-raid-setup.md)
3. **Controller Management → Select Boot Device** = **VD_OS** (dropdown; commit with Enter; exit via Dashboard **Finish**)
4. Reboot — UEFI0116 should be gone. **No OS** until Ubuntu USB install is expected (Windows Boot Manager leftover is harmless).

---

## Part 5 — Ubuntu install (drivers usually built-in)

When PERC virtual disks exist, the Ubuntu installer typically sees **three disks** without loading extra drivers (verified on **26.04**; same on 24.04).

**Kernel module:** `megaraid_sas` (included in Ubuntu for Dell PERC).

**Use “Load driver” in installer only if:** installer shows **no disks** but PERC BIOS shows VDs correctly → then note PERC model in inventory and search Dell/Ubuntu for rare HBA edge cases (uncommon on T440).

---

## Part 6 — Post-install tools (on Ubuntu)

Run these **after** first successful boot and `sudo apt update`.

### Always install

```bash
sudo apt install -y smartmontools curl wget
```

Check disks:

```bash
lsblk
sudo smartctl -a /dev/sda
```

(Use the device names `lsblk` shows — may be `/dev/sda`, `/dev/sdb`, etc.)

### PERC CLI — perccli or storcli (recommended)

Used by CLM host monitor for RAID visibility. Install **after** you know PERC model from Part 2.

**Find the package:**

1. Dell Support → Service Tag → **Drivers & Downloads**.
2. Category: **SAS RAID** or search **perccli** / **storcli**.
3. OS: **Linux** → **Ubuntu Server 26.04** (or **24.04** if 26.04 is not listed; or closest Linux x86_64 entry).
4. Download **`.deb`** (Ubuntu) or **`.zip`** with Linux binary.

**Install .deb example:**

```bash
# After copying file to server, e.g. scp from Windows:
sudo dpkg -i perccli_*.deb
sudo perccli /c0 show
```

**StorCLI alternative** (some generations use `storcli64` instead of `perccli`):

```bash
sudo dpkg -i storcli_*.deb
sudo storcli64 /c0 show
```

**Fill when installed:**

| Tool | Package version | Command that works |
|------|-----------------|-------------------|
| perccli | **007.1623.0000.0000** (weapon-x, 2026-08-29) | `sudo perccli /c0 show` |

### OpenManage Server Administrator (optional)

Full Dell hardware monitoring from Linux. Heavier install; skip for MVP if `perccli` + host monitor are enough.

1. Dell Support → **OpenManage** → Linux → **Ubuntu 26.04** (or 24.04 if 26.04 is not listed).
2. Follow Dell’s **repository setup** for Ubuntu (commands change by OMSA version).
3. Typical end state: `omreport storage pdisk controller=0` style commands.

Document exact commands here when you run them:

```
# _paste Dell repo setup + install commands after first successful install_
```

### iDRAC (optional)

If you configure iDRAC with a LAN IP, firmware updates can be done from a browser (`https://<idrac-ip>`) without Ubuntu. Record iDRAC IP and firmware in [00-hardware-inventory.md](../00-hardware-inventory.md). No separate Ubuntu driver required for basic iDRAC use.

---

## Part 7 — Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| UEFI0116 loop | No boot VD / stale PERC config | [01-perc-raid-setup.md](01-perc-raid-setup.md) — HII, not Ctrl+R |
| Create Virtual Disk missing | Stale config; only Convert to Non-RAID + Clear Configuration | **Clear Configuration** |
| Manage Preserved Cache missing | No cache to manage; option hidden | Use Clear Configuration if Create VD still missing |
| Finish on Driver Health without entering PERC | Returns to UEFI0116 | Enter the yellow PERC H750 line first |
| Ubuntu sees **zero** disks | No VDs or wrong boot mode | Confirm VDs in H750 utility; UEFI boot |
| Ubuntu sees **one** big disk only | Installed to wrong layout | Reinstall; use custom layout on VD_OS only |
| Foreign config, wiped disks | Old PERC metadata | Clear foreign in PERC — safe |
| `perccli` not found | Not installed yet | Part 6; not blocking for OS install |
| Drive failed in PERC | Bad HDD | Replace bay; rebuild RAID per PERC wizard |

---

## Part 8 — Checklist (bring-up day)

- [ ] Record service tag + PERC model in inventory
- [ ] Driver Health Manager — note and fix all warnings
- [ ] Clear foreign config if present (wiped drives OK)
- [ ] Create VD_OS, VD_Prod, VD_Mirror
- [ ] Set VD_OS as boot; UEFI0116 gone
- [ ] Install Ubuntu 26.04 on VD_OS; OpenSSH enabled
- [ ] `lsblk` shows prod/mirror VDs
- [ ] Install smartmontools + perccli/storcli
- [ ] Fill firmware table in this doc + inventory

---

## Related

- [01-perc-raid-setup.md](01-perc-raid-setup.md)
- [02-ubuntu-install-and-drivers.md](../02-ubuntu-install-and-drivers.md)
- [00-hardware-inventory.md](../00-hardware-inventory.md)

## Firmware / driver health log (fill at server)

| Date | Screen / tool | Device | Message | Action taken | Result |
|------|-----------------|--------|---------|--------------|--------|
| | Driver Health Manager | PERC H750 Adapter | Configuration Required | Entered HII via yellow link | Opened utility |
| | Adapter Health Protocol | Preserved cache / missing VDs | Enter in input box | Opened dashboard |
| 2026-08-25 | Configuration Management | Create VD hidden | Clear Configuration | Create VD appeared |
| 2026-08-25 | Create Virtual Disk | — | VD_OS RAID0, VD_Prod RAID1, VD_Mirror RAID1 | UEFI0116 gone on reboot |
