> **Superseded — do not use for status.** Authoritative phase/status: [08-delivery-roadmap](Synthesized/08-delivery-roadmap.md) (snapshot **2026-11-02**). Kept for history only.

---
name: Unified Cable Platform Plan
overview: Combine the existing architecture, SEO, and scaling docs into one delivery plan centered on PostgreSQL, a split Cable solution, role/scope-based API security with self-managed JWT authentication, and self-hosted S3-compatible object storage (MinIO) for event imagery served to Apollo.
todos:
  - id: cable-split
    content: Split Cable into CableDatabase, CableApi, and CableMigrate projects with PostgreSQL/Npgsql-only EF setup
    status: completed
  - id: domain-contracts
    content: Finalize multi-city domain schema, dedup/indexing strategy, and OpenAPI contracts
    status: completed
  - id: jwt-rbac
    content: Implement self-managed JWT auth with role-to-scope policy enforcement and audit logging
    status: completed
  - id: api-surface
    content: Implement public read endpoints and protected ingest/admin/ops endpoints with idempotency and observability
    status: completed
  - id: mercury-ts
    content: Rebuild Mercury TypeScript pipeline and integrate scoped auth + venue automation error transitions
    status: completed
  - id: apollo-ts-seo
    content: Rebuild Apollo TypeScript client/UX and implement structured data, metadata, and sitemap workflows
    status: completed
  - id: deploy-ops
    content: Deploy Cable+Postgres on T440 (weapon-x LAN test) with secure connectivity, backups, and monitoring
    status: cancelled
  - id: media-object-storage
    content: Provision MinIO on T440, wire Mercury upload + DB image URL fields, TLS for media host, backup bucket with Postgres
    status: completed
  - id: pilot-rollout
    content: Run Chattanooga pilot, validate quality gates, then onboard next city
    status: cancelled
isProject: false
---

# Unified Multi-City Implementation Plan

## Scope and Outcomes

- Consolidate `cable`, `Mercury30`, and `apollo` into one coherent platform roadmap.
- Standardize on PostgreSQL for Cable data and migrations.
- Add self-managed JWT authentication with role-based authorization and scope enforcement.
- Keep core city/event read endpoints public for discovery while protecting ingest/admin/ops APIs.
- Use **self-hosted S3-compatible object storage** (MinIO on the Pi stack) as the canonical store for event poster imagery; Apollo consumes **HTTPS image URLs** returned by public read APIs (no S3 SDK in the browser). Rationale and ops tradeoffs align with [Research Docs/cursor_image_source_placement_in_react.md](Research%20Docs/cursor_image_source_placement_in_react.md) (MinIO, TLS, disk, backups).

## Baseline Architecture

- `CableDatabase` (.NET class library): EF Core entities, `CableDbContext`, migrations, Npgsql provider.
- `CableApi` (.NET web API): public read endpoints + authenticated ingest/admin/ops modules.
- `CableMigrate` (.NET console): applies migrations via connection string flag.
- `Mercury30` (TypeScript): adapter-normalize-publish ingestion pipeline.
- `apollo` (TypeScript): city-scoped frontend, SEO-focused event discovery UX.
- **MinIO** (or equivalent S3-compatible server): object storage co-located with Cable on Raspberry Pi (Docker Compose). Mercury (or Cable ingest) **writes** objects; PostgreSQL stores **metadata** and **image URL** (or object key + server-resolved public base URL). Apollo loads images via **direct browser `GET`** to the URL returned in API payloads (not proxied through Cable), which keeps the API lean and matches CDN/object-storage patterns.

```mermaid
flowchart LR
  subgraph dataLayer [PostgresCore]
    pg[(PostgreSQL)]
  end

  subgraph cableLayer [CableServices]
    readApi[PublicReadAPI]
    ingestApi[IngestAPIAuth]
    adminApi[AdminOpsAPIAuth]
    authSvc[JWTAuthAndScopes]
  end

  subgraph ingestionLayer [MercuryTS]
    scheduler[Scheduler]
    adapters[VenueAdapters]
    publisher[Publisher]
  end

  subgraph webLayer [ApolloTS]
    cityUi[CityEventPages]
    seo[StructuredDataAndSitemaps]
  end

  cityUi --> readApi
  seo --> cityUi
  scheduler --> adapters --> publisher --> ingestApi
  readApi --> pg
  ingestApi --> pg
  adminApi --> pg
  authSvc --> ingestApi
  authSvc --> adminApi
```

Pi-side media topology (logical; same Compose network as API and database):

```mermaid
flowchart LR
  subgraph piStack [PiDockerCompose]
    api[CableApi]
    pg[(PostgreSQL)]
    minio[MinIO_S3API]
  end
  mercury[MercuryTS] -->|ingest_upload| minio
  mercury -->|metadata| api
  api --> pg
  apollo[ApolloTS] -->|public_read| api
  apollo -->|img_src_HTTPS| minio
```

**Deployment mode (image access):** LAN-only, Tailscale, and public internet each imply different choices—e.g. strict **private bucket + presigned URLs** from the API vs a **public-read** bucket for non-sensitive posters. Capture the chosen mode in ops runbooks; Apollo still only needs stable HTTPS URLs in JSON (including JSON-LD / `og:image` if those fields mirror API data).

## Phase 1 - Restructure Cable into 3 Projects

- Split current single `cable` project into:
  - `[CableDatabase](C:/Users/tbeng/Desktop/weapon-prime/cable/CableDatabase/CableDatabase.csproj)`
  - `[CableApi](C:/Users/tbeng/Desktop/weapon-prime/cable/CableApi/CableApi.csproj)`
  - `[CableMigrate](C:/Users/tbeng/Desktop/weapon-prime/cable/CableMigrate/CableMigrate.csproj)`
- Move API host files (`Program`, controllers, appsettings, launch settings) into `CableApi`.
- Keep EF migrations in `CableDatabase`; configure Npgsql only.
- Update `[cable.sln](C:/Users/tbeng/Desktop/weapon-prime/cable/cable.sln)` to include the 3-project layout.

## Phase 2 - PostgreSQL Data Model and Contracts

- Define/confirm entities for `City`, `Venue`, `Event`, `ScrapeRun`, `IngestBatch`, and user/auth tables.
- Add dedup constraints/indexes for city/date/event identity.
- Implement venue automation fields and state model (`enabled`, `disabled`, `paused`, `error`).
- **Event and venue imagery:** choose one consistent strategy—store **`imageUrl`** (absolute HTTPS) on `Event` / venue branding fields, **or** store **`imageObjectKey`** (and optionally bucket) plus a **server-configured public base URL** that Cable resolves when serializing public read DTOs. If using **private buckets**, the read API returns **time-limited presigned URLs** (same model as AWS S3); document expiry behavior for Apollo caching.
- Publish OpenAPI from `CableApi` as source of truth for generated TS clients; public event/venue schemas must expose **browser-safe** image URLs (absolute HTTPS, no mixed content).

## Phase 3 - Authentication and Authorization (Self-Managed JWT)

- Implement local identity model in Cable:
  - users, roles, role-scope mappings, token metadata/revocation.
- Add auth endpoints for login/refresh/token lifecycle (admin-created users initially).
- Issue signed JWT access tokens with role + scope claims.
- Authorization model:
  - Public (anonymous): city/event/venue read endpoints used by Apollo.
  - Scoped auth required: ingest endpoints (Mercury service account scope), admin endpoints, ops endpoints.
- Introduce policy-based authorization in `CableApi` with explicit scope policies (example: `ingest:write`, `venues:automation:write`, `ops:read`, `users:manage`).
- Add audit logging for privileged actions and failed authorization attempts.

## Phase 4 - Cable Endpoint Surface and Guardrails

- Public read APIs: city list, city events, venue events, filters/pagination.
- Protected ingest APIs: batch ingest + idempotency handling.
- Protected admin APIs: venue automation transitions and policy controls.
- Protected ops APIs: health, metrics, scrape-run diagnostics.
- Add correlation IDs, structured logs, and failure telemetry.

## Phase 5 - Mercury30 TypeScript Rebuild

- Rebuild into scheduler/adapters/normalizer/publisher modules.
- Enforce scheduler query only for `is_scraper_enabled=true` and `automation_status=enabled`.
- Authenticate Mercury to Cable ingest/admin endpoints using service account JWT scope.
- Implement retry, backoff, venue-level rate limiting, and error escalation to `error` state via admin API.
- **Media pipeline:** during normalize/publish, optionally **download** source images from upstream hosts (Ticketmaster, Squarespace, venue CDNs, etc.), **upload** to MinIO using a deterministic key layout (e.g. `{citySlug}/{eventId}/{contentHash}.jpg`), and send Cable the resulting **URL or object key** in ingest payloads. This reduces dependence on third-party hotlinks and keeps Apollo on stable, self-controlled URLs. Use S3-compatible SDKs or presigned PUT flows as appropriate; align credentials with scoped ingest secrets.

## Phase 6 - Apollo TypeScript Rebuild + Google Discovery

- Rebuild Apollo around generated API client and city-scoped routes (`/{citySlug}`).
- **Images:** use **event/venue image URLs from the API** only (`<img src={url} />` or equivalent); Apollo does **not** embed an S3 client. Enforce **HTTPS**, handle **`onError`** and placeholders for missing/broken assets, and avoid bundling large poster art in the Vite bundle. For **small static** assets (favicon, logos) kept under `public/`, use **root-relative** paths (leading `/`) and `import.meta.env.BASE_URL` when deployed under a subpath—see [Research Docs/cursor_image_source_placement_in_react.md](Research%20Docs/cursor_image_source_placement_in_react.md) (relative paths break on nested SPA routes).
- Keep primary event browsing pages crawlable and public-facing.
- Add SEO implementation:
  - route-specific title/meta/canonical
  - JSON-LD (`MusicEvent`, `Place`)
  - sitemap index + city/event segmented sitemaps + `lastmod`
  - internal linking city <-> venue <-> event
- Add Search Console workflow for indexing feedback and sitemap submissions.

## Phase 7 - Deployment and Operations

- Host `CableApi` + PostgreSQL on Raspberry Pi (Docker Compose).
- **MinIO:** run MinIO on the **internal Docker network** alongside API and Postgres; expose object HTTP(S) through a **reverse proxy** (Caddy or nginx) on a dedicated hostname (e.g. `media.example.com`) with TLS. Do not expose the MinIO console/API admin port broadly without hardening.
- **Disk:** prefer **USB SSD or NVMe** (or HAT) for PostgreSQL data **and** MinIO volumes; SD cards are a poor fit for sustained object + DB I/O and wear.
- **Backups:** schedule encrypted backups for **PostgreSQL and MinIO bucket data** (or the backing volume); document and test **restore** for both.
- **Security:** strong MinIO credentials, firewall rules, regular image updates; choose **public-read bucket** for non-sensitive posters vs **private objects + presigned GET URLs** when limiting hotlinking or time-bound access is required. Optional: **Cloudflare** (or similar) in front of the media host for edge caching and basic abuse/rate shaping.
- Expose API securely (tunnel/reverse proxy), enforce HTTPS and auth on protected routes.
- Host Apollo on AWS with environment-based API base URL.
- Operational safeguards:
  - secrets outside repo
  - encrypted daily PostgreSQL backups
  - restore drills
  - alerting for ingest failures/auth anomalies
- **Alternatives** to MinIO for S3-compatible storage (Garage, SeaweedFS) remain valid; MinIO is the default for documentation breadth and client support.

## Phase 8 - Rollout and Validation

- Pilot Chattanooga first with quality gates (dedup, parse success, freshness, failure rates).
- Onboard next city only after venue scraper QA and automation readiness checks.
- MVP completion criteria:
  - Mercury -> Cable ingest flow stable
  - Cable read APIs power Apollo end-to-end
  - role/scope authorization working for ingest/admin/ops
  - event pages emit valid structured data and are indexed
  - backups/restore and baseline monitoring verified
  - event/venue imagery served via **stable HTTPS URLs** from the chosen object-storage model (public bucket or presigned URLs), with Pi-side MinIO and backups validated for media data

## Key File Anchors

- `[cable/cable/Program.cs](cable/cable/Program.cs)`
- `[cable/Cable.Database/CableDbContext.cs](cable/Cable.Database/CableDbContext.cs)`
- `[Mercury30/src/mercury-orchestrator.ts](Mercury30/src/mercury-orchestrator.ts)`
- `[Mercury30/src/venue-scrapers/index.ts](Mercury30/src/venue-scrapers/index.ts)`
- `[apollo/src/main.jsx](apollo/src/main.jsx)`
- `[apollo/src/modules/Events/index.jsx](apollo/src/modules/Events/index.jsx)`

## Implementation Notes

- Keep read endpoints intentionally anonymous to maximize discoverability; keep write/control planes authenticated and scoped.
- Prefer incremental delivery with contract-first OpenAPI and generated clients to reduce integration churn.
- Defer advanced identity features (self-registration, social login, MFA) until post-MVP unless needed earlier.
- **Media:** until Cable and Mercury emit canonical MinIO-backed URLs, Apollo may continue to use legacy test fixtures with third-party `eventImgSrc` values; replacing those is a data-pipeline concern, not a frontend-only change.

