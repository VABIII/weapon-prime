# 00 — Replication Index

Rebuild Chatt Live Music from documentation alone.

**Workspace root:** `C:\Users\tbeng\Desktop\weapon-prime` (monorepo — clone `git@github.com:VABIII/weapon-prime.git`, branch **`dev`**)  
**Documentation:** [`docs/README.md`](../README.md)

### Monorepo layout

| Directory | Purpose |
|-----------|---------|
| `cable/` | Backend API, EF migrations, Docker compose for local Postgres/MinIO |
| `apollo-redux/` | Frontend (Vite + React) |
| `mercury_redux/` | Venue scrapers + Cable ingest |
| `hosting/` | Production Docker compose, warm-sync, health monitor |
| `apollo/` | Legacy frontend (static assets source for apollo-redux) |
| `docs/` | Runbooks and architecture docs |

Legacy Apollo assets (logos, heroes): `C:\Users\tbeng\Desktop\weapon-prime\apollo\public\`

## Phase status

| Phase | Status | Runbook |
|-------|--------|---------|
| 0 Foundation | Done | 01–04, 13 |
| 1 Core platform | Done | 05, 06, 07 |
| 2 Community MVP | Done | [08-community-mvp.md](08-community-mvp.md) |
| 3 Messaging | Done | [09-dm-messaging.md](09-dm-messaging.md) |
| Apollo UI polish | Done | [06-apollo-redux-build-and-deploy.md](06-apollo-redux-build-and-deploy.md) (UI polish section) |
| 4 Discovery (SEO) | Done | [10-discovery-seo.md](10-discovery-seo.md) |
| 5 Ops hardening | **Next** | [11-cisco-switch-and-cloudflare-public-edge.md](11-cisco-switch-and-cloudflare-public-edge.md) · 06-hosting-and-operations (synthesized) |
| 6 Mobile | Not started | 09-mobile-app (synthesized) |

## Where we left off

**weapon-x** (T440, `192.168.40.186`) runs the **LAN test stack** (snapshot **2026-11-02**; stack unchanged since **2026-09-04**): Postgres + MinIO (Docker), Cable API on `:5265` (`clm-cable-api.service`), Mercury ingest via Playwright Docker (~207 events). Apollo-redux runs on Windows against the LAN IP.

Deploy / rebuild: [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) · `python hosting/scripts/deploy-lan-test.py` · [05-mercury-scraper-guide.md](05-mercury-scraper-guide.md) (Mercury section)

| Track | Status | Next |
|-------|--------|------|
| **Prod hardware** | Parts 1–8 LAN test complete (2026-09-04); snapshot 2026-11-02 | Phase 5 ops — Cloudflare Tunnel, warm-sync, clm-host-monitor, off-site backups |
| **App Phase 5** | Phases 0–4 done; LAN E2E verified on weapon-x | [Runbook 11](11-cisco-switch-and-cloudflare-public-edge.md) — public tunnel, backups, monitoring, pilot gates |

- **Access:** `ssh vabiii@192.168.40.186` · Cockpit `https://192.168.40.186:9090` · [ssh helpers](../Hosting%20and%20Hardware%20Docs/ssh/README.md) · [Admin start/stop](../Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md)
- **Dev stack:** Postgres `localhost:5433`, MinIO `9000`, Cable API `5265` (`dotnet run`), Apollo `5173` (`npm run dev`)
- **Data:** ~207 events ingested via Mercury; posters in `clm-posters` with public read
- **Cable API:** not a Docker container — run/debug from IDE or `dotnet run --project CableApi/CableApi.csproj`

## Reading order

1. [01-dev-machine-setup.md](01-dev-machine-setup.md)
2. [02-local-docker-stack.md](02-local-docker-stack.md)
3. [13-infisical-secrets-vault.md](13-infisical-secrets-vault.md)
4. [03-database-schema-and-migrations.md](03-database-schema-and-migrations.md)
5. [04-cable-api-reference.md](04-cable-api-reference.md)
6. [05-mercury-scraper-guide.md](05-mercury-scraper-guide.md)
7. [06-apollo-redux-build-and-deploy.md](06-apollo-redux-build-and-deploy.md)
8. [07-minio-media-pipeline.md](07-minio-media-pipeline.md)
9. [08-community-mvp.md](08-community-mvp.md)
10. [09-dm-messaging.md](09-dm-messaging.md)
11. [10-discovery-seo.md](10-discovery-seo.md)
12. [11-cisco-switch-and-cloudflare-public-edge.md](11-cisco-switch-and-cloudflare-public-edge.md) — Phase 5: switch + Cloudflare tunnel

## Phase 0 smoke test

1. `docker compose up -d` in `cable/`
2. `dotnet run --project CableMigrate/CableMigrate.csproj`
3. `dotnet run --project CableApi/CableApi.csproj` — Swagger at `/swagger`
4. POST `/api/auth/login` with dev admin credentials
5. GET `/api/health` returns 200

## Dev credentials (local only)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@chattlivemusic.local | ChangeMeDev123! |
| Community demo | demo@chattlivemusic.local | CommunityDev123! |
| Community demo 2 | demo2@chattlivemusic.local | CommunityDev123! |
| Mercury service | mercury-service@chattlivemusic.local | MercuryDevService123! |
| Ingest API key | — | dev-ingest-key-change-me |

Postgres: user `vern`, password `BobMarley1981`, db `cabledb`, port **5433**.

## Decision log

| Date | Decision |
|------|----------|
| 2026-09-02 | **weapon-prime monorepo** — single git repo `VABIII/weapon-prime` (default branch `dev`); no submodules; app code in `cable/`, `apollo-redux/`, `mercury_redux/`, `hosting/` |
| 2026-11-02 | **Docs snapshot** — authoritative status date; weapon-x LAN stack unchanged since Part 8 (2026-09-04); Phases 0–4 done, Phase 5 next |
| 2026-07-04 | Infisical self-hosted for secrets; Postgres Docker on host port 5433; MinIO on 9000 |
| 2026-07-04 | `clm-posters` public read in dev; Cable applies bucket policy on startup |
| 2026-07-04 | SEO Option A: SPA + react-helmet-async + JSON-LD + build-time sitemaps |
