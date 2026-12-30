# 11 — Cisco switch and Cloudflare public edge

**Phase 5 walkthrough** for someone new to networking and Cloudflare.

You already have **weapon-x** running the backend on your home LAN (Postgres, MinIO, Cable, Mercury). This guide covers:

1. **Optional:** Put the **Cisco Catalyst 3560-CX** in the path so the server, your PC, and other gear share a proper switch.
2. **Required for the public internet:** **Cloudflare** — account, DNS for **chattanoogalivemusic.org**, and a **Tunnel** so `api` and `media` hostnames reach weapon-x **without** opening ports on your home router.

**Canonical server ops:** [06-clm-admin-server.md](../Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md) · **Architecture:** [06-hosting-and-operations.md](../Synthesized/06-hosting-and-operations.md)

---

## Before you start

### What you should have working already

| Item | How you know |
|------|----------------|
| weapon-x stack | `http://192.168.40.186:5265/api/health` returns OK from your PC |
| SSH | `ssh vabiii@192.168.40.186` works |
| Domain | You **own** **chattanoogalivemusic.org** |
| AWS frontend | Site already loads at **https://chattanoogalivemusic.org** (Apollo static on AWS) |

### Target end state (simple picture)

```text
Internet user
  ├─► https://chattanoogalivemusic.org          → AWS (unchanged)
  ├─► https://api.chattanoogalivemusic.org      → Cloudflare Tunnel → weapon-x Cable :5265
  └─► https://media.chattanoogalivemusic.org    → Cloudflare Tunnel → weapon-x MinIO :9000

Home LAN (optional Cisco switch)
  Router ──► Switch ──► weapon-x, your PC, Wi‑Fi AP, etc.
```

### Words you will see

| Term | Plain meaning |
|------|----------------|
| **DNS** | Phone book: turns a name like `api.chattanoogalivemusic.org` into directions for traffic |
| **Cloudflare** | Company that hosts your DNS and can proxy/tunnel traffic to your server |
| **Tunnel (cloudflared)** | A small program on weapon-x that makes **outbound** connections to Cloudflare so you do **not** port-forward |
| **Port-forward** | Opening holes in your router — **we avoid this** for API/media |
| **Subdomain** | The part before your domain: `api.` and `media.` |
| **DHCP** | Router assigns local IP addresses (weapon-x uses **192.168.40.186** today) |
| **ufw** | Ubuntu firewall on weapon-x |

### Hostnames used in this project

| Hostname | Purpose |
|----------|---------|
| `chattanoogalivemusic.org` | Public website (AWS) |
| `api.chattanoogalivemusic.org` | Cable API |
| `media.chattanoogalivemusic.org` | Event posters (MinIO) |

---

## Part 1 — Cisco switch (physical LAN)

**You can skip Part 1 for now.** weapon-x was validated with the T440 **plugged directly into the router**. The switch is for a cleaner home rack and extra PoE ports (access points, etc.). **Cloudflare does not require the switch.**

### 1.1 What the switch is (and is not)

- **Model:** Cisco Catalyst **3560-CX** (`WS-C3560CX-8PC-S`).
- **It is:** A wired Ethernet switch for your **inside** network.
- **It is not:** Your internet connection, your Wi‑Fi router, or Cloudflare. It never replaces the router.

### 1.2 Goal wiring (recommended)

Use **one** LAN port on your **home router** as the “upstream” to the switch.

```text
[ Internet ]
     │
[ Home router ]  (only device that talks to ISP)
     │  one LAN port
     ▼
[ Cisco 3560-CX ]
     ├── Port → weapon-x (T440) onboard NIC (eno1)
     ├── Port → Your Windows PC (optional)
     └── Port → Other gear (AP, printer, …)
```

**Practical port choice (typical):**

| Switch port | Connect to |
|-------------|------------|
| **9 or 10** (uplink-style) | Router LAN port |
| **1–8** (PoE+) | Server, PC, PoE devices |

Use a **known-good Cat5e/Cat6** cable for each link. Link lights on the switch should go green when connected.

### 1.3 Move weapon-x onto the switch (step by step)

1. **Do not power off the router.**
2. Note weapon-x’s current IP: **192.168.40.186** (from [06-clm-admin-server.md](../Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md)).
3. Unplug the Ethernet cable from **router → T440 eno1**.
4. Plug **router LAN → switch uplink port** (9 or 10).
5. Plug **switch access port → T440 eno1**.
6. Wait 30–60 seconds. Link LEDs on both switch ports should be lit.
7. From your PC (still on the same home network — via switch or Wi‑Fi):

   ```powershell
   ssh vabiii@192.168.40.186
   ```

8. If SSH fails, the server may have got a **new** DHCP address. Options:
   - Open the router’s admin page → **connected devices** → find **weapon-x** or MAC **f4:ee:08:1b:2e:08**.
   - Or connect a monitor/keyboard to the T440, log in, run `ip a` and read the IPv4 on `eno1`.

### 1.4 Reserve the server IP on your router (strongly recommended)

DHCP can change the server’s IP after reboot and break your LAN bookmarks and tunnel config references.

1. Log into your **router** admin UI (often `192.168.40.1` or similar — check router label).
2. Find **DHCP reservation** / **Address reservation** / **Static DHCP**.
3. Create a reservation:
   - **MAC:** `f4:ee:08:1b:2e:08`
   - **IP:** `192.168.40.186` (or your chosen fixed IP)
   - **Name:** `weapon-x`
4. Reboot weapon-x once and confirm the same IP returns.

### 1.5 Verify the stack still works on LAN

From Windows:

```powershell
curl.exe -s http://192.168.40.186:5265/api/health
```

Expect JSON with a healthy status. If that works, **Part 1 is done** for MVP.

### 1.6 When you need Cisco console configuration (advanced)

If link lights are good but **nothing** gets an IP, the switch may need a factory reset or basic config. That requires a **console cable** and Cisco CLI — outside beginner MVP. Stay on **router → T440 direct** until you have console help or a network admin.

**Do not** expose the switch’s management interface to the internet.

---

## Part 2 — Cloudflare account and add your domain

You will use **two** Cloudflare web apps with the **same login**:

| URL | Used for |
|-----|----------|
| [https://dash.cloudflare.com](https://dash.cloudflare.com) | Domain, DNS, SSL |
| [https://one.dash.cloudflare.com](https://one.dash.cloudflare.com) | Zero Trust **Tunnels** |

### 2.1 Create an account

1. Open [https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. Sign up and verify your email.
3. Log in to the main dashboard.

### 2.2 Add **chattanoogalivemusic.org**

1. Click **Add a site** (or **Websites** → **Add a site**).
2. Enter: `chattanoogalivemusic.org`
3. Choose the **Free** plan (enough for DNS + Tunnel for this project).
4. Cloudflare scans existing DNS records. If your site is on AWS today, you may already see records — **do not delete them yet**.
5. Cloudflare shows **two nameservers** (example shape: `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`).

### 2.3 Point the domain to Cloudflare (registrar)

1. Log in where you **registered** `.org` (GoDaddy, Namecheap, Cloudflare Registrar, etc.).
2. Find **Nameservers** / **DNS** settings for **chattanoogalivemusic.org**.
3. Replace existing nameservers with the **two Cloudflare nameservers** from step 2.2.
4. Save. Propagation can take **minutes to 48 hours**.
5. In Cloudflare, wait until the site status is **Active** (email when ready).

**Important:** Until Cloudflare is Active, tunnel hostnames will not work publicly.

### 2.4 Replace Route 53 nameservers (your setup — AWS Amplify)

Cloudflare is telling you to **remove** the four **Route 53** nameservers (`ns-….awsdns-…`) and use **only** these two (yours may differ — copy from your screen):

| Action | Nameserver |
|--------|------------|
| **Add / use** | `ainsley.ns.cloudflare.com` |
| **Add / use** | `drew.ns.cloudflare.com` |
| **Remove** | `ns-1445.awsdns-52.org` |
| **Remove** | `ns-1779.awsdns-30.co.uk` |
| **Remove** | `ns-281.awsdns-35.com` |
| **Remove** | `ns-608.awsdns-12.net` |

**Do this in AWS, not in Cloudflare:**

1. Open **[Route 53](https://console.aws.amazon.com/route53/)** (same AWS account as Amplify **apollo**).
2. Left menu → **Registered domains** (under **Domains**).  
   - If **chattanoogalivemusic.org** is listed → click it → **Edit nameservers** (or **Add or edit name servers**).  
   - If the domain is **not** listed here, it is registered elsewhere (GoDaddy, etc.) — change nameservers **there** instead, using the same two Cloudflare nameservers.
3. Choose **Use custom name servers** (wording may vary).
4. Delete all four `awsdns` entries. Enter **only** the two Cloudflare nameservers from your Cloudflare page.
5. Save.

**Before you save (strongly recommended):**

1. Copy Amplify **DNS record values** using **§3.1** below (`Actions` → **View DNS records**, or Route 53 hosted zone). You will recreate them in Cloudflare after the switch.
2. In Cloudflare onboarding, if it **imported** DNS records from the scan, keep them until you verify — do not delete Amplify-related records until the site works on Cloudflare DNS.

**After saving nameservers:**

1. Return to Cloudflare → click **Continue** / **Check nameservers** on the nameserver instructions page.
2. Wait until Cloudflare shows the site **Active** (minutes to 48 hours).
3. Go to **Part 3** below and fix DNS for Amplify **before** you worry about the tunnel.

**What you are not changing yet:** Amplify app, branches, or build — only **who answers DNS queries** (Cloudflare instead of Route 53). The site should keep working once Cloudflare DNS has the right records.

---

## Part 3 — DNS: keep AWS Amplify website + room for API/media

Your **website** stays on **AWS Amplify** (**apollo** app). You only move **DNS** to Cloudflare. Backend hostnames (`api`, `media`) come from the **tunnel** in Part 4.

### 3.1 AWS Amplify — where to find DNS records (current console)

Amplify’s **new Hosting UI** splits two different screens. Do **not** confuse them.

| Control on **Custom domains** card | Opens | Use for Cloudflare DNS? |
|-----------------------------------|--------|-------------------------|
| **Domain configuration** (gear) | **Subdomains** editor — root/`www` → branch, apex→www redirect, SSL choice | **No** — routing only ([Managing subdomains](https://docs.aws.amazon.com/amplify/latest/userguide/to-manage-subdomains.html)) |
| **Actions** (dropdown) → **View DNS records** | Table of **CNAME** targets (`*.cloudfront.net`) + **ACM validation** CNAMEs | **Yes** — copy these into Cloudflare |

**Path (primary — AWS documented):**

1. AWS Console → **Amplify** → app **apollo** → left nav **Hosting** → **Custom domains**.
2. On the **chattanoogalivemusic.org** card (status **Available**), open the **Actions** dropdown (not the gear).
3. Choose **View DNS records**.
4. Screenshot or copy every row. You typically need:
   - **App / CloudFront CNAME** — name `www` (and apex if listed) → value like `dxxxxxxxx.cloudfront.net`.
   - **Certificate verification CNAME** — name starts with `_` → value ends with `.acm-validations.aws` (keep **DNS only** in Cloudflare forever so Amplify can renew SSL).

Official: [Third-party DNS provider](https://docs.aws.amazon.com/amplify/latest/userguide/to-add-a-custom-domain-managed-by-a-third-party-dns-provider.html) (step: *Actions → View DNS records*) · [Cloudflare + Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/to-add-a-custom-domain-managed-by-cloudflare.html).

**If “View DNS records” is missing or empty**

Your domain may have been wired with **Route 53 automatic** records only. Use the backup source:

1. **Route 53** → **Hosted zones** → **chattanoogalivemusic.org**.
2. Copy **CNAME** / **A/ALIAS** records for **`www`** and the **apex** that point at **CloudFront** or Amplify-related targets (ignore NS/SOA unless debugging).

**Subdomain routing (gear screen) — confirm, don’t copy for DNS**

Open **Domain configuration** only to verify:

- Root + **www** → branch **main**
- Redirect **https://chattanoogalivemusic.org** → **https://www.chattanoogalivemusic.org**
- **Amplify managed certificate**

Leave those settings as-is when moving DNS to Cloudflare.

### 3.2 Recreate records in Cloudflare DNS

**dash.cloudflare.com** → **chattanoogalivemusic.org** → **DNS** → **Records**.

1. Compare Cloudflare’s imported records to **Actions → View DNS records** (or Route 53 hosted zone). Edit or add until they match.
2. Typical Amplify + Cloudflare pattern:

   | Type | Name | Target | Proxy status |
   |------|------|--------|--------------|
   | CNAME | `www` | *(paste Amplify CNAME target)* | **DNS only** (grey cloud) — recommended first |
   | CNAME | `@` | *(same CloudFront target if Amplify uses apex CNAME)* | **DNS only** |

   Cloudflare can flatten CNAME on apex (`@`). Use **exact** hostnames Amplify shows — do not guess.

3. **Proxy (orange cloud):** Leave **off** (grey) for Amplify records until the site and **Amplify managed** SSL both show healthy. Orange cloud can break certificate validation or caching; turn on later if you want Cloudflare in front of the static site.

4. Test in an incognito window:
   - `https://www.chattanoogalivemusic.org` loads the app.
   - `https://chattanoogalivemusic.org` redirects to `www` (Amplify behavior).

5. In Amplify **Custom domains**, if status flips to **Pending verification** or **Failed**, use **Actions → View DNS records** again and add any new **ACM validation** CNAME in Cloudflare (**DNS only**, grey cloud).

**Do not** create manual `api` or `media` A records to your home IP. Part 4 creates `api` and `media` via the tunnel.

### 3.3 Route 53 hosted zone (optional cleanup)

After Cloudflare is Active and the site works, the old **Route 53 hosted zone** for this domain is **no longer used** for public DNS (nameservers point to Cloudflare). You can leave the zone for reference or delete it later to avoid confusion — **do not** point the registrar back to AWS unless you are rolling back.

### 3.4 SSL/TLS mode (Cloudflare dashboard)

**SSL/TLS** → Overview:

- For AWS-only website on grey cloud: **Full** or **Full (strict)** depending on CloudFront cert setup.
- For tunnel origins on weapon-x (HTTP on localhost): Cloudflare edge still uses HTTPS; origin can be HTTP — **Full** is typical.

Details: [Cloudflare SSL modes](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/).

---

## Part 4 — Create the Cloudflare Tunnel (Zero Trust)

The tunnel connects Cloudflare to services **on weapon-x**. Traffic flows **outbound** from your house; no router port-forward.

### 4.1 Open Zero Trust

1. Go to [https://one.dash.cloudflare.com](https://one.dash.cloudflare.com).
2. First visit: pick a **team name** (e.g. `clm`) — this is only for Zero Trust admin URLs, not your public site name.

### 4.2 Create a tunnel

1. **Networks** → **Tunnels** (menu names may vary slightly).
2. **Create a tunnel**.
3. Name: `weapon-x-clm` (any clear name).
4. Connector type: **Cloudflared**.
5. Cloudflare shows an **install command** or **token**. You need the **token** on weapon-x later.

**Save the token somewhere safe** (password manager). It is a secret — same class as [`CLOUDFLARE_TUNNEL_TOKEN`](../Synthesized/13-secrets-catalog.md). Never commit it to git.

### 4.3 Add public hostnames (routes)

Still in the tunnel setup, add **Public Hostnames** (published routes):

**Route 1 — Cable API**

| Field | Value |
|-------|--------|
| Subdomain | `api` |
| Domain | `chattanoogalivemusic.org` |
| Type | HTTP |
| URL | `localhost:5265` |

**Route 2 — MinIO (posters)**

| Field | Value |
|-------|--------|
| Subdomain | `media` |
| Domain | `chattanoogalivemusic.org` |
| Type | HTTP |
| URL | `localhost:9000` |

Save each route. Cloudflare creates DNS for `api` and `media` automatically.

### 4.4 What not to publish

| Service | Port | Why |
|---------|------|-----|
| Cockpit | 9090 | Server admin — LAN only |
| CLM host monitor | 5080 | LAN only — see [05-clm-host-monitor.md](../Hosting%20and%20Hardware%20Docs/05-clm-host-monitor.md) |
| Postgres | 5432 | Database — never public |
| MinIO console | 9001 | Admin UI — keep off the tunnel |
| SSH | 22 | Use LAN/VPN only |

---

## Part 5 — Install cloudflared on weapon-x

SSH to the server:

```powershell
ssh vabiii@192.168.40.186
```

### 5.1 Option A — Docker (matches repo compose)

On weapon-x, your compose file lives at `/srv/clm/prod/compose/docker-compose.prod.yml`.

1. Create a secrets file **on the server only** (not in git):

   ```bash
   sudo nano /srv/clm/prod/compose/.env.cloudflare
   ```

   Contents (paste your real token):

   ```text
   CLOUDFLARE_TUNNEL_TOKEN=paste-token-from-cloudflare-here
   ```

   Lock permissions:

   ```bash
   sudo chmod 600 /srv/clm/prod/compose/.env.cloudflare
   ```

2. Uncomment the `cloudflared` service in `docker-compose.prod.yml` on the server (or merge from repo [`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml)).

3. Start the tunnel container from the compose directory:

   ```bash
   cd /srv/clm/prod/compose && docker compose --env-file .env --env-file .env.cloudflare up -d cloudflared
   ```

4. Check logs:

   ```bash
   docker logs cloudflared --tail 50
   ```

   Look for “Registered tunnel connection” or similar success lines.

### 5.2 Option B — cloudflared systemd (alternative)

If you prefer not to use Docker for the tunnel, install `cloudflared` from Cloudflare’s package repo and run `cloudflared service install <TOKEN>` per Cloudflare’s Linux docs. Option A keeps everything in Compose with Postgres/MinIO.

### 5.3 Router check

**Do not** add port forwarding for 5265 or 9000 on your home router. The tunnel must carry public traffic.

---

## Part 6 — Update Cable and MinIO for public URLs

LAN test used **192.168.40.186** in config so your PC could load posters. The public internet needs **https** hostnames.

### 6.1 Production env file on weapon-x

Cable reads env from **`/srv/clm/prod/compose/cable-api.lan.env`** today (see [06-clm-admin-server.md](../Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md)). For public prod, create or edit a **production** env (example name: `cable-api.prod.env`) — keep passwords aligned with `.env` for Postgres/MinIO.

Template based on [`hosting/config/cable-api.lan.env.example`](../../hosting/config/cable-api.lan.env.example):

```text
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://0.0.0.0:5265
ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=cabledb;Username=vern;Password=YOUR_POSTGRES_PASSWORD"
Cable__IngestApiKey=YOUR_STRONG_INGEST_KEY
Cable__PublicBaseUrl=https://api.chattanoogalivemusic.org
Minio__Endpoint=127.0.0.1:9000
Minio__UseSsl=false
Minio__AccessKey=clm_minio
Minio__SecretKey=YOUR_MINIO_PASSWORD
Minio__PublicBaseUrl=https://media.chattanoogalivemusic.org
```

**Notes:**

- **`Production`** disables dev-only Swagger/seeding behavior you relied on in LAN test.
- **`Minio__Endpoint`** stays **local** (127.0.0.1:9000) — Cable talks to MinIO on the same machine.
- **`Minio__PublicBaseUrl`** is what browsers use in poster URLs — must be **`https://media.chattanoogalivemusic.org`**.

Point `clm-cable-api.service` at the prod env file (update `EnvironmentFile=` in the unit on weapon-x), then:

```bash
sudo systemctl daemon-reload && sudo systemctl restart clm-cable-api
```

### 6.2 Mercury on weapon-x

In `/srv/clm/prod/compose/mercury_redux/.env` (see [05-mercury-scraper-guide.md](05-mercury-scraper-guide.md)):

```text
CABLE_BASE_URL=https://api.chattanoogalivemusic.org
MINIO_PUBLIC_BASE_URL=https://media.chattanoogalivemusic.org
```

Use Mercury service JWT or ingest key as today. Re-run a scrape after changing URLs so new posters use public media URLs.

### 6.3 Existing events in the database

Events ingested with old LAN URLs may still store old poster links until re-ingested or updated. After going public, run a Mercury scrape and spot-check one event in Apollo.

---

## Part 7 — Apollo production build (AWS)

When you deploy apollo-redux to AWS (see [06-apollo-redux-build-and-deploy.md](06-apollo-redux-build-and-deploy.md)):

```text
VITE_SITE_URL=https://chattanoogalivemusic.org
VITE_CABLE_BASE_URL=https://api.chattanoogalivemusic.org
```

Build and upload `dist/` to S3/CloudFront as you do today. Regenerate sitemaps with production env:

```powershell
cd C:\Users\tbeng\Desktop\weapon-prime\apollo-redux && npm run build
```

(`build` runs sitemap generation with `VITE_SITE_URL`.)

Until AWS is rebuilt, you can still test the public API from any network:

```powershell
curl.exe -s https://api.chattanoogalivemusic.org/api/health
```

---

## Part 8 — Verification checklist

Work through in order. Check each box before calling Phase 5 “API live.”

### LAN (after switch, if used)

- [ ] `ssh vabiii@192.168.40.186` works
- [ ] `http://192.168.40.186:5265/api/health` OK from PC

### Cloudflare DNS

- [ ] **chattanoogalivemusic.org** is **Active** in Cloudflare
- [ ] Website still loads on AWS
- [ ] DNS records for `api` and `media` exist (from tunnel)

### Tunnel

- [ ] `cloudflared` running on weapon-x (Docker logs clean)
- [ ] `https://api.chattanoogalivemusic.org/api/health` OK from phone on **cellular** (not Wi‑Fi) — proves it is not just LAN
- [ ] Open an event poster URL from API JSON — `https://media.chattanoogalivemusic.org/...` returns **200**

### Security sanity

- [ ] No router port-forward for 5265, 9000, 5432, 22
- [ ] Strong ingest key and MinIO passwords (not dev defaults)
- [ ] Tunnel token not in git

### Optional next (same Phase 5 family)

- [ ] Warm mirror sync — [04-mirror-strategies.md](../Hosting%20and%20Hardware%20Docs/04-mirror-strategies.md)
- [ ] Backups — [runbooks/03-restore-from-backup.md](../Hosting%20and%20Hardware%20Docs/runbooks/03-restore-from-backup.md)
- [ ] Google Search Console — [10-discovery-seo.md](10-discovery-seo.md)

---

## Troubleshooting

| Symptom | Things to check |
|---------|------------------|
| **NXDOMAIN** or `nslookup www` shows CNAME but no **Addresses**; apex fails | CloudFront target typo: **`d218`** (digit 1) vs **`d2l8`** (letter L) — verify with `nslookup -type=A TARGET.cloudfront.net 8.8.8.8` (must return IPs). Fix `@` and `www` CNAME in Cloudflare to match **Amplify → View DNS records** exactly. |
| Website down after moving DNS to Cloudflare | AWS DNS records missing/wrong in Cloudflare **DNS**; fix `@`/`www` first |
| Tunnel hostname 502/503 | `cloudflared` not running; Cable not on `:5265`; check `docker logs cloudflared` and `systemctl status clm-cable-api` |
| API works, posters 403/broken | `Minio__PublicBaseUrl` still LAN IP; bucket policy; restart Cable after env change |
| API works on Wi‑Fi only | You are hitting LAN IP, not tunnel — test with cellular |
| SSH broke after switch | New DHCP IP — use router reservations or `ip a` on console |
| MinIO oddities through tunnel | Some setups need a reverse proxy in front of MinIO; if `media` fails, note error in logs and consider Caddy on localhost — advanced follow-up |

---

## Related documentation

| Doc | Topic |
|-----|--------|
| [06-hosting-and-operations.md](../Synthesized/06-hosting-and-operations.md) | Hybrid architecture |
| [13-secrets-catalog.md](../Synthesized/13-secrets-catalog.md) | Secret key names |
| [07-minio-media-pipeline.md](07-minio-media-pipeline.md) | Buckets and poster policy |
| [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) | How LAN test was built |
| [hosting/README.md](../../hosting/README.md) | Deploy scripts and compose |

---

## Decision log

| Date | Note |
|------|------|
| 2026-11-02 | Guide created; domain **chattanoogalivemusic.org**; weapon-x LAN stack unchanged since 2026-09-04 |
