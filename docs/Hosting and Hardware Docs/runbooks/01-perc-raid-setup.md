# runbooks/01 — PERC RAID Setup (H750 HII)

This chassis uses a **PERC H750 Adapter (Slot 4)**. There is **no Ctrl+R** legacy RAID BIOS. Configure arrays in the **HII Configuration Utility**.

**Prerequisite:** [00-dell-drivers-and-firmware.md](00-dell-drivers-and-firmware.md) — UEFI0116 / Driver Health Manager.

**Status 2026-08-25:** VD_OS, VD_Prod, and VD_Mirror **already created**. This runbook is the record of how, plus the path if you must rebuild.

Target layout → [01-disk-layout-perc-raid.md](../01-disk-layout-perc-raid.md)

## How to enter the utility

1. Power on. If **UEFI0116** appears, press a key → Driver Health Manager.
2. Highlight **BROADCOM EFI SAS Driver PERC H750 Adapter** (arrow keys, not Tab-to-Finish) → **Enter**.
3. On **Adapter Driver Health Protocol Utility** / critical message: **Enter** to focus the input box, type a key, **Enter** to submit — opens the RAID dashboard.
4. Alternatively after UEFI0116 is gone: **F2** → **Device Settings** → **RAID Controller in Slot 4: Dell PERC H750 Adapter Configuration Utility**.

Dashboard should show **Physical Disks: 5**, **BBU: Yes**.

## If Create Virtual Disk is missing

**Configuration Management** may only list **Convert to Non-RAID Disk** and **Clear Configuration**.

- Do **not** Convert to Non-RAID (that is JBOD; we want RAID).
- **Create Virtual Disk** is hidden while stale controller config remains (old VDs / preserved-cache leftover).
- **Manage Preserved Cache** may be **absent** from Advanced Controller Management if there is no cache to manage.
- Run **Configuration Management → Clear Configuration** (safe on pre-wiped empty disks). After that, Create Virtual Disk appears.

## Create virtual disks (already done 2026-08-25)

**Configuration Management → Create Virtual Disk**, three times:

| Name | RAID | Disks | Notes |
|------|------|-------|-------|
| **VD_OS** | RAID 0 | 1× 1 TB | PERC **Select Boot Device** = this VD |
| **VD_Prod** | RAID 1 | 2× 1 TB | Live Postgres + MinIO |
| **VD_Mirror** | RAID 1 | 2× 1 TB | Warm-sync failover |

- **Fast** initialize
- **Write Back** OK (BBU present)

**Select Boot Device** lives on **Controller Management** (dropdown). Change commits on **Enter**; there may be **no Save** on that page. Exit via Dashboard **Finish** (not **Default**).

## After reboot with no OS yet

Expect **No boot device / OS detected**: leftover **Windows Boot Manager**, optical, PXE. That is **normal** until Ubuntu is on VD_OS.

**Next step after arrays exist:** Ubuntu USB — [02-ubuntu-install-and-drivers.md](../02-ubuntu-install-and-drivers.md) (**OS installed 2026-08-26**; **Parts 1–8 LAN test done 2026-09-04**).

## Verify (if rebuilding)

| Virtual disk | RAID | Boot |
|--------------|------|------|
| VD_OS | 0 | Yes (PERC Select Boot Device) |
| VD_Prod | 1 | No |
| VD_Mirror | 1 | No |

Record physical slot → VD in [00-hardware-inventory.md](../00-hardware-inventory.md) when convenient.
