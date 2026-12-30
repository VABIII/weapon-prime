# 06 — Hosting and Operations

## Purpose

Defines the hybrid MVP hosting model (tower server backend + AWS frontend), LAN switch role, Docker stack layout, security, backups, monitoring, and the documented path to full self-hosting.

## Decisions locked in

- **Hybrid MVP** — CableApi + PostgreSQL + MinIO on **Dell EMC PowerEdge T440**; Apollo static site on AWS.
- **LAN switch** — **Cisco Catalyst 3560-CX** (`WS-C3560CX-8PC-S`) for access ports, PoE, and uplinks.
- **Cloudflare Tunnel** preferred for exposing `api.*` and `media.*` without inbound port forwarding.
- **Secrets outside repo** — **Infisical self-hosted** (primary); User Secrets / env vars as dev fallback. See [13-secrets-catalog.md](13-secrets-catalog.md).
- **Encrypted daily backups** off-device for Postgres and MinIO data.
- **Full self-host** documented as future path, not MVP default.
- **Raspberry Pi retired** — Pi 5 is no longer the production host (superseded 2026-08-24).

## MVP hosting layout (target public prod)

| Component | Host | Exposure |
|-----------|------|----------|
| CableApi | PowerEdge T440 (**systemd on weapon-x today**; optional Docker image in compose) | Cloudflare Tunnel → `api.yourdomain.com` |
| PostgreSQL | T440 (Docker Compose) | Internal network only |
| MinIO | T440 (Docker Compose) | Tunnel/proxy → `media.yourdomain.com` |
| Apollo static site | AWS (S3 + CloudFront or equivalent) | Public HTTPS |
| Mercury | T440 (Playwright Docker on Ubuntu 26.04) | Authenticated ingest to Cable API; see [05-mercury-scraper-guide.md](../Runbooks/05-mercury-scraper-guide.md) |
| Access / PoE LAN | Cisco 3560-CX | Local only (not public edge) |

**As-built on weapon-x (2026-11-02):** Postgres + MinIO in Docker; Cable via **`clm-cable-api.service`**; Apollo on Windows for LAN E2E — see [Current deployment](#current-deployment--lan-test-2026-11-02) below.

```mermaid
flowchart TB
  users[Users]
  cdn[AWS_CloudFront]
  tunnel[CloudflareTunnel]
  sw[Cisco3560CX]
  t440[PowerEdgeT440]

  users --> cdn
  cdn --> apolloStatic[Apollo_dist]
  users --> tunnel
  tunnel --> t440
  sw --> t440
  subgraph dockerStack [Docker_on_T440]
    pg[(PostgreSQL)]
    minio[MinIO]
  end
  cableHost[CableApi_systemd]
  t440 --> dockerStack
  t440 --> cableHost
  cableHost --> pg
  cableHost --> minio
  mercury[MercuryTS] --> cableHost
```

## Current deployment — LAN test (2026-11-02)

Authoritative snapshot. **Stack unchanged** since Part 8 completed **2026-09-04**.

**weapon-x** (`192.168.40.186`) runs the backend stack for home-LAN validation; Apollo-redux runs on Windows (`npm run dev` or `hosting/scripts/start-apollo-dev.ps1`).

| Component | How it runs on weapon-x |
|-----------|-------------------------|
| PostgreSQL + MinIO | Docker Compose — [`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml) |
| Cable API | Host process — `clm-cable-api.service` (env: `cable-api.lan.env`) |
| Mercury | Playwright Docker — [`mercury_redux/scripts/run-mercury-docker.sh`](../../mercury_redux/scripts/run-mercury-docker.sh) |

One-command deploy (Cable + Docker infra): `python hosting/scripts/deploy-lan-test.py`. Mercury is deployed separately — [LAN test plan](../lan_backend_test_env_b116c45a.plan.md).

**Not yet deployed:** Cloudflare Tunnel ([Runbook 11](../Runbooks/11-cisco-switch-and-cloudflare-public-edge.md)), warm mirror sync, clm-host-monitor, off-site backups, AWS Apollo CDN with public API URLs.

## Hardware baseline

### Production server — Dell EMC PowerEdge T440

| Spec (as procured) | Notes |
|--------------------|-------|
| Form factor | Tower |
| Drive bays | 8× 3.5" hot-swap; **5× 1 TB** used in PERC layout below; remaining bays empty |
| OS | **Ubuntu Server 26.04 LTS** |
| PERC layout | **VD_OS** (1 disk) + **VD_Prod** (RAID 1, 2 disks) + **VD_Mirror** (RAID 1, 2 disks) |
| Boot bring-up | **UEFI0116 resolved 2026-08-25**. **Ubuntu 26.04 on VD_OS 2026-08-26** (air-gapped). **Parts 1–8 LAN test done** on **`weapon-x`** (**2026-09-04**; snapshot **2026-11-02**) — Postgres, MinIO, Cable systemd, Mercury Docker. **Next:** Cloudflare Tunnel, warm-sync, clm-host-monitor — [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) |
| Role | Single-host MVP: CableApi + Postgres + MinIO (+ optional Redis, Infisical, cloudflared) |

**Detailed bring-up, PERC steps, mirror sync, and health monitor:** [Hosting and Hardware Docs](../Hosting%20and%20Hardware%20Docs/README.md)

#### Disk and mount layout (MVP)

| Virtual disk | RAID | Mount | Purpose |
|--------------|------|-------|---------|
| VD_OS | Single | `/`, `/srv/clm/backups`, `/srv/clm/health` | Ubuntu, encrypted backup staging, health monitor logs |
| VD_Prod | RAID 1 | `/srv/clm/prod` | Live Postgres, MinIO, Docker compose |
| VD_Mirror | RAID 1 | `/srv/clm/mirror` | Warm-sync replica (15 min); failover source |

Production Compose bind mounts: [`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml)

**Ops expectations:**

- Prefer **PERC hardware RAID** (or OS software RAID) for OS + data volumes — RAID ≠ backup; keep encrypted off-device copies.
- Put Postgres + MinIO on **SSD/NVMe** if available (or a dedicated SSD RAID virtual disk); spinning 7.2k SATA is acceptable for bulk MinIO cold data but weaker for DB latency.
- Active cooling, reliable PSU (redundant if present), wired Ethernet via the Cisco switch, **UPS** sized for graceful shutdown.
- Confirm installed CPU, RAM, NIC speeds in iDRAC / System Inventory. RAID: **PERC H750 Slot 4** recorded in [00-hardware-inventory.md](../Hosting%20and%20Hardware%20Docs/00-hardware-inventory.md).

### LAN switch — Cisco Catalyst 3560-CX (`WS-C3560CX-8PC-S`)

| Spec | Value |
|------|-------|
| Ports 1–8 | Gigabit copper **PoE+**, **240 W** total PoE budget |
| Ports 9–10 | Gigabit copper uplinks / access |
| Ports 11–12 | **SFP** (fiber/copper modules; Class 1 laser) |
| Console | RJ-45 + mini-USB |
| Role | Managed access switch: server, APs, cameras, workstations; **not** the public internet edge |

Cloudflare Tunnel / home router remains the WAN path; the 3560-CX stays on the trusted LAN.

### Growth path (optional)

When local capacity, RAID layout, or server-side FFmpeg outgrow a single T440 volume plan, add dedicated NAS or expand T440 bays/SSDs. Historical Pi+UGREEN path → [open-research/nas-storage-topology.md](open-research/nas-storage-topology.md) (reframed for T440 baseline).

### Upgrade triggers

| Trigger | Action |
|---------|--------|
| MinIO > **70%** usable data volume | Add drives / expand RAID VD; or migrate MinIO to dedicated NAS |
| Need stronger **RAID** / hot spare | Configure PERC VD with spare; fill empty bays |
| Server-side **FFmpeg** / thumbnails at volume | Run FFmpeg worker on T440 if CPU allows; else NAS/cloud |
| Event-night **egress saturation** | Cloudflare cache rules; consider cloud media origin |
| SignalR / group chat | Optional Redis container (512 MB–1 GB) on T440 |
| Postgres messages > **5M rows** | Table partitioning → [open-research/chat-storage-nosql.md](open-research/chat-storage-nosql.md) |

### Architecture tiers

| Tier | Hardware | Best for |
|------|----------|----------|
| **0 — Single T440** | PowerEdge T440 + Cisco 3560-CX LAN | **MVP**; API + DB + MinIO; 1080p client transcode |
| **1a — T440 + expanded storage** | More/faster disks or SSD tier on T440 | Growing library; better DB I/O |
| **1b — T440 + NAS compute** | T440 (API/DB) + NAS Docker (MinIO + FFmpeg) | Offload media I/O and transcode |
| **2 — NAS/secondary-primary** | Secondary host runs media stack | Full self-host media scale |
| **3 — Hybrid cloud** | On-prem API/DB + cloud CDN | 4K HLS at scale |

Prefer serving MinIO from the host that holds the disks (T440 or NAS), not proxying large bodies through an underpowered hop. Details → [open-research/media-compression-and-4k.md](open-research/media-compression-and-4k.md).

## Docker Compose services

Production compose ([`hosting/docker-compose.prod.yml`](../../hosting/docker-compose.prod.yml)) runs **Postgres + MinIO** on weapon-x. **`cable-api`** service is commented until containerized deploy is chosen; Cable runs as **host systemd** today.

| Service | Notes |
|---------|-------|
| `postgres` | PostgreSQL with volume on data VD |
| `minio` | S3-compatible storage on data volume |
| `cable-api` (optional) | .NET 9 API container — future prod path |
| `caddy` or `nginx` | TLS termination, route to API and media (Phase 5) |
| Optional `redis` | Caching, SignalR backplane, rate limits if needed |
| Optional **NAS** | MinIO + FFmpeg + backups (Tier 1b); see [nas-storage-topology.md](open-research/nas-storage-topology.md) |

MinIO topology detail → [05-media-and-storage](05-media-and-storage.md).

## Security

| Control | Implementation |
|---------|----------------|
| Ingest/auth endpoints | JWT required; scoped policies |
| Public read | Rate-limited |
| MinIO | Strong credentials; admin console not broadly exposed |
| TLS | Let's Encrypt via reverse proxy or Cloudflare |
| Firewall | Minimal open ports; prefer tunnel over direct forward |
| Switch | Keep management VLAN/credentials locked down; no public exposure of switch UI |
| Updates | Regular container image + host OS updates |

## Operations checklist

| Task | Frequency |
|------|-----------|
| Encrypted Postgres backup | Daily, off-device |
| MinIO bucket/volume backup | Daily, with Postgres |
| Restore drill | Monthly minimum |
| Health check monitoring | Continuous (`/health` + [CLM host monitor](../Hosting%20and%20Hardware%20Docs/05-clm-host-monitor.md) on `:5080` LAN) |
| Warm sync prod → mirror | Every 15 min — [mirror strategies](../Hosting%20and%20Hardware%20Docs/04-mirror-strategies.md) |
| Ingest failure alerts | On threshold |
| Auth anomaly alerts | On repeated failures |
| Scrape run history review | Weekly during pilot |
| iDRAC / hardware health | Weekly (drives, PSU, temps) |

## Non-functional requirements

- Define API p95 read latency and ingestion throughput targets before load testing
- Observability: health checks, scrape run history, structured logs with correlation IDs
- Disaster recovery: documented restore procedure for Postgres + MinIO
- Backward-compatible API versioning for frontend safety

## Multi-city rollout (ops)

Start Chattanooga; onboard one city at a time.

**Venue readiness checklist:**

- Selector stability
- Legal/TOS constraints for scraping
- Timezone validation
- Expected event volume
- Scraper QA pass before enabling (`disabled` → `enabled`)

**Quality gates before city goes live:**

- Dedup rate threshold
- Parse success rate
- Scrape failure rate
- Freshness SLA

Venue automation state machine → [02-backend-cable-mercury](02-backend-cable-mercury.md).

## Dependencies

- Media ops → [05-media-and-storage](05-media-and-storage.md)
- Pilot gates → [08-delivery-roadmap](08-delivery-roadmap.md)

## Open research

- [Media compression and 4K](open-research/media-compression-and-4k.md) — upgrade matrix, bandwidth sizing
- [NAS storage topology](open-research/nas-storage-topology.md) — optional growth beyond T440; drive configs, RAID, TCO
- [Full self-host migration](open-research/full-self-host-migration.md) — Apollo on T440, bandwidth sizing, AWS exit checklist

## Hardware bring-up (detailed)

→ [Hosting and Hardware Docs](../Hosting%20and%20Hardware%20Docs/README.md) — PERC, Ubuntu install, warm mirror, failover runbooks, `clm-host-monitor`
