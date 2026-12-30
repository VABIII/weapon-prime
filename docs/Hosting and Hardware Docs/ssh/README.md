# SSH — weapon-x (T440)

Windows-side helpers for SSH to the production server. Connection facts live in **`weapon-x.host.json`** (no passwords).

| Field | Value |
|-------|-------|
| Hostname | **weapon-x** |
| User | **vabiii** |
| LAN IP | **192.168.40.186** (DHCP, 2026-08-29) |
| Port | **22** |
| NIC | **eno1** — MAC `f4:ee:08:1b:2e:08` |

Inventory: [00-hardware-inventory.md](../00-hardware-inventory.md)

## Quick start (PowerShell)

From this folder:

```powershell
cd "C:\Users\tbeng\Desktop\weapon-prime\docs\Hosting and Hardware Docs\ssh"

# Optional: check reachability
.\Test-WeaponXConnection.ps1

# Interactive login
.\Connect-WeaponX.ps1

# Inside SSH session, logout:
#   exit
```

Or without scripts:

```powershell
ssh vabiii@192.168.40.186
```

## Scripts

| Script | Purpose |
|--------|---------|
| [Connect-WeaponX.ps1](Connect-WeaponX.ps1) | Open SSH session (reads `weapon-x.host.json`) |
| [Disconnect-WeaponX.ps1](Disconnect-WeaponX.ps1) | Reminder to type `exit`; `-Force` kills local `ssh.exe` |
| [Test-WeaponXConnection.ps1](Test-WeaponXConnection.ps1) | Ping + TCP 22 check |
| [Install-OpenSshConfig.ps1](Install-OpenSshConfig.ps1) | Add `Host weapon-x` to `%USERPROFILE%\.ssh\config` |
| [Get-WeaponXHost.ps1](Get-WeaponXHost.ps1) | Load JSON config (used by other scripts) |

### Optional: SSH config alias

```powershell
.\Install-OpenSshConfig.ps1
ssh weapon-x
```

Snippet source: [ssh-config.snippet](ssh-config.snippet)

### Run one remote command

```powershell
.\Connect-WeaponX.ps1 -Command "hostname"
```

## First-time host key

When prompted, accept the server key. Recorded fingerprint (2026-08-29):

```text
SHA256:pLWU0JGCj1zcyuZovold1CbkRBAdjeJ4leaM6i+j7cVk
```

## If the IP changes

DHCP may assign a new address after reboot. On the server console:

```bash
ip a show eno1
```

Update **`weapon-x.host.json`**, [00-hardware-inventory.md](../00-hardware-inventory.md), and **`ssh-config.snippet`**, then re-run `Install-OpenSshConfig.ps1` if you use the alias.

**Stable IP:** reserve MAC `f4:ee:08:1b:2e:08` -> `192.168.40.186` in the router DHCP settings.

## Security

- Never commit passwords or private keys to this repo.
- **ufw active** on weapon-x (OpenSSH + Cockpit 9090) — see [02-ubuntu-install-and-drivers.md](../02-ubuntu-install-and-drivers.md) Part 6.

## Related

- [06-clm-admin-server.md](../06-clm-admin-server.md) — **start/stop scripts, ports, credentials index**
- [03-linux-basics-for-windows-users.md](../03-linux-basics-for-windows-users.md)
- [02-ubuntu-install-and-drivers.md](../02-ubuntu-install-and-drivers.md) — Part 3 (network), Part 9 (SSH)
