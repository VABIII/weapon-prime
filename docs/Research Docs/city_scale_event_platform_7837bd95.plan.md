> **Superseded** by [Synthesized/](../Synthesized/) — see [02-backend-cable-mercury](../Synthesized/02-backend-cable-mercury.md), [07-seo-and-discovery](../Synthesized/07-seo-and-discovery.md), [08-delivery-roadmap](../Synthesized/08-delivery-roadmap.md). Kept for history.

---
name: City Scale Event Platform
overview: Rebuild Mercury and Apollo in TypeScript around Cable as the central API/database, then deploy Cable+Postgres on a Raspberry Pi and Apollo on AWS with secure connectivity and operational guardrails.
todos:
  - id: define-domain-schema
    content: Design and approve multi-city Postgres schema and dedup rules in Cable
    status: pending
  - id: add-venue-automation-controls
    content: Add venue-level scraper enablement/disablement state and management workflow
    status: pending
  - id: define-automation-state-machine
    content: Define venue automation state machine transitions, ownership, and failure guardrails
    status: pending
  - id: implement-google-discovery
    content: Add structured event SEO, sitemap strategy, and Google visibility workflows for city/venue pages
    status: pending
  - id: build-cable-contracts
    content: Implement Cable ingest/read/ops endpoint contracts and OpenAPI output
    status: pending
  - id: rewrite-mercury-ts
    content: Rebuild Mercury as adapter-normalize-publish TypeScript pipeline
    status: pending
  - id: rewrite-apollo-ts
    content: Rebuild Apollo as TypeScript city-scoped frontend using generated API client
    status: pending
  - id: deploy-pi-stack
    content: Set up Raspberry Pi Docker stack, secure API exposure, and backup/monitoring
    status: pending
  - id: run-city-pilot
    content: Execute Chattanooga MVP validation then onboard first additional city
    status: pending
isProject: false
---

# Multi-City Event Platform Implementation Plan

## Goals

- Make `cable` the single source of truth for event data and API access.
- Rebuild `Mercury30` and `apollo` in TypeScript with shared contracts and city-scale data modeling.
- Run API + database locally on Raspberry Pi 5, while hosting frontend on AWS.
- Track and control per-venue automation state (enabled/disabled/paused/failing) as the system scales across cities.
- Improve search discovery for live music queries in each covered city using Google-friendly event publishing practices.

## Current Codebase Anchors

- Existing API/bootstrap reference: [cable/cable/Program.cs](cable/cable/Program.cs)
- Existing DB context/migrations reference: [cable/Cable.Database/CableDbContext.cs](cable/Cable.Database/CableDbContext.cs), [cable/Cable.Database/Migrations/20260401212642_Initial.cs](cable/Cable.Database/Migrations/20260401212642_Initial.cs)
- Existing frontend reference: [apollo/src/main.jsx](apollo/src/main.jsx), [apollo/src/modules/Events/index.jsx](apollo/src/modules/Events/index.jsx)
- Existing scraper/orchestrator reference: [Mercury30/src/mercury-orchestrator.ts](Mercury30/src/mercury-orchestrator.ts), [Mercury30/src/venue-scrapers/index.ts](Mercury30/src/venue-scrapers/index.ts), [Mercury30/src/atlas-service.ts](Mercury30/src/atlas-service.ts)

## Target Architecture

```mermaid
flowchart LR
  subgraph mercuryLayer [MercuryTS]
    scheduler[JobScheduler]
    adapters[VenueAdapters]
    normalizer[NormalizeDedup]
  end

  subgraph cableLayer [CableAPI]
    ingestApi[IngestEndpoints]
    readApi[ReadEndpoints]
    opsApi[HealthMetricsAdmin]
  end

  subgraph dataLayer [Postgres]
    cityTbl[Cities]
    venueTbl[Venues]
    eventTbl[Events]
    runTbl[ScrapeRuns]
  end

  subgraph frontendLayer [ApolloTS on AWS]
    webUi[CityEventUX]
    edgeCache[CDNCache]
  end

  scheduler --> adapters --> normalizer --> ingestApi
  ingestApi --> eventTbl
  ingestApi --> runTbl
  readApi --> cityTbl
  readApi --> venueTbl
  readApi --> eventTbl
  webUi --> edgeCache --> readApi
  opsApi --> runTbl
```



## Venue Automation State Machine

### Canonical States

- `disabled`: venue is configured but never scheduled by Mercury.
- `enabled`: venue is eligible for normal scheduling and scraping.
- `paused`: venue is intentionally paused by operator policy.
- `error`: venue is auto-disabled by failure policy and requires operator action.

### Transition Diagram

```mermaid
stateDiagram-v2
  [*] --> disabled: venueCreated
  disabled --> enabled: operatorEnable
  enabled --> paused: operatorPause
  paused --> enabled: operatorResume
  enabled --> error: failureThresholdReached
  error --> paused: operatorAcknowledge
  error --> enabled: operatorReenable
  paused --> disabled: operatorDisable
  enabled --> disabled: operatorDisable
```



### Transition Rules and Ownership

- `operatorEnable`, `operatorDisable`, `operatorPause`, and `operatorResume` are admin actions in Cable.
- `failureThresholdReached` is raised by Mercury when consecutive failures exceed policy (example: 5 failed runs).
- Mercury proposes transition to `error`; Cable validates and persists every transition as system authority.
- New venues default to `disabled` until scraper QA passes.

### Guards and Side Effects

- Only `enabled` venues are returned by scheduler selection queries.
- Entering `error` sets `is_scraper_enabled=false`, writes `last_error_at`, and stores `last_error_message`.
- Successful scrape in `enabled` updates `last_scrape_at` and `last_success_at`; it does not alter state.
- `paused` preserves venue metadata but blocks scheduling until explicit resume.
- `disabled` removes scheduling eligibility while retaining historical scrape/event records.

### Operational Policies

- Failure policy configuration (global plus optional per-venue override):
  - `max_consecutive_failures`
  - `cooldown_minutes`
  - `auto_pause_after_error` (boolean)
- Recovery policy:
  - Production requires operator acknowledgement before `error -> enabled`.
  - Staging can allow auto-recovery for rapid scraper iteration.

## Phase 1: Platform Contracts and Data Model

- Define domain objects for `City`, `Venue`, `Event`, `ScrapeRun`, and `IngestBatch` in `cable`.
- Replace placeholder migration with real relational schema and indexes for city/date queries and dedup.
- Extend `Venue` schema with automation fields:
  - `is_scraper_enabled` (boolean)
  - `automation_status` (enum: `enabled`, `disabled`, `paused`, `error`)
  - `last_scrape_at`, `last_success_at`, `last_error_at`, `last_error_message`
  - `scrape_frequency_minutes` and optional `next_scheduled_scrape_at`
- Define ingestion contract and read contract:
  - Private ingest endpoints for Mercury.
  - Public read endpoints for Apollo.
- Generate and publish OpenAPI spec from `cable`; set this as the source of truth for TS client generation.

## Phase 2: Cable as Central API/DB

- Keep `cable` on .NET 9, but add clear module boundaries:
  - `Ingest` (authenticated)
  - `Read` (public)
  - `Ops` (admin/health)
- Add key endpoints:
  - `POST /ingest/events/batch`
  - `GET /cities`
  - `GET /cities/{slug}/events`
  - `GET /venues/{id}/events`
  - `GET /venues?city={slug}&automationStatus={status}`
  - `PATCH /admin/venues/{id}/automation` (enable/disable/pause scraper)
  - `GET /health` and `GET /metrics`
- Add ingestion idempotency logic in API layer (dedup key from venue + canonical title + start datetime).
- Add structured logging and request correlation IDs.

## Phase 3: Mercury TypeScript Rebuild

- Rebuild Mercury as a pipeline app with clear packages/modules:
  - `scheduler` (city/venue scrape cadence)
  - `adapters` (site-specific extraction)
  - `normalizer` (timezone, date parsing, field canonicalization)
  - `publisher` (typed API client to Cable ingest)
- Scheduler behavior must only run venues with `is_scraper_enabled=true` and `automation_status=enabled`.
- On repeated scraper failures, Mercury marks venue automation as `error` and records error metadata through Cable admin/ops endpoints.
- Keep raw extraction data optional for debugging; store minimal normalized event payload for production writes.
- Implement retry policy and rate limiting per venue source.
- Add run metadata and status posting to Cable ops endpoints.

## Phase 4: Apollo TypeScript Rebuild

- Rebuild Apollo using TypeScript-first architecture and generated API client from Cable OpenAPI.
- Organize UX around city scope from day one (`/{citySlug}` route model).
- Implement filtering and pagination via Cable query params (date range, venue, category).
- Add frontend caching strategy (stale-while-revalidate) and clear empty/error states.

## Phase 4.5: Google Events Visibility and Search Discovery

- Implement structured data on event and venue pages using `schema.org` JSON-LD:
  - `MusicEvent` (name, start/end, location, offers, image, performer)
  - `Place` for venue metadata
  - canonical event URLs with stable IDs
- Build event-focused sitemap strategy:
  - `sitemap.xml` index plus city-partitioned event sitemaps
  - include `lastmod` updates whenever event data changes
  - auto-expire old event URLs from active sitemaps
- Improve technical SEO for local live-music intent:
  - city landing pages (`/cities/{slug}`) with crawlable event lists
  - venue pages and internal links between city/venue/event pages
  - server-rendered metadata and Open Graph tags for event detail pages
- Establish Google indexing feedback loop:
  - verify domain in Google Search Console
  - monitor coverage/indexing reports for event URLs
  - submit high-value city and event sitemaps after major updates
- Add content strategy to increase inclusion likelihood for live-music searches:
  - unique city intro copy and venue summaries
  - normalized NAP details (name/address/place) where available
  - avoid duplicate thin pages by consolidating near-identical event entries

## Out of Scope for This Plan

- Ingesting Google-owned event corpus into your platform. The selected strategy is to maximize inclusion of your own event inventory in Google surfaces through structured publishing and SEO.

## Phase 5: Raspberry Pi Hosting and Home Ops

- Hardware baseline:
  - Raspberry Pi 5 (8GB), NVMe SSD, active cooling case, reliable PSU, wired Ethernet, small UPS.
- Runtime baseline:
  - Docker Compose services for `cable-api`, `postgres`, optional `redis`, and reverse proxy/tunnel agent.
- Connectivity:
  - Prefer Cloudflare Tunnel for exposing `api.yourdomain.com` without direct inbound port forwarding.
- Security:
  - Ingest endpoints require auth token.
  - Public read endpoints rate-limited.
  - Secrets moved out of checked-in config.
  - Daily encrypted DB backup off-device.

## Phase 6: Multi-City Rollout Strategy

- Start with Chattanooga as a baseline city profile.
- Onboard one new city at a time with a venue readiness checklist:
  - selector stability
  - legal/TOS constraints
  - timezone validation
  - expected event volume
- Include an automation readiness gate per venue:
  - default new venues to `disabled`
  - enable only after scraper QA pass
  - auto-pause on sustained failure threshold
- Define quality gates before each city goes live:
  - dedup rate threshold
  - parse success rate
  - scrape failure rate
  - freshness SLA

## Non-Functional Requirements (Must-Have)

- API p95 read latency target and ingestion throughput target defined before load testing.
- Observability: health checks, scrape run history, ingest failure alerts.
- Disaster recovery: restore test from backup at least monthly.
- Backward-compatible API versioning for frontend safety.

## Suggested Delivery Order

- Week 1-2: data model, contracts, Cable ingest/read scaffolding.
- Week 3-4: Mercury pipeline rewrite + end-to-end ingest flow.
- Week 5-6: Apollo TS rewrite + city/date filtering UX + JSON-LD/schema integration.
- Week 7: sitemap automation, Search Console setup, and indexing QA.
- Week 8: Pi deployment hardening, tunnel, backups, monitoring.
- Week 9: first non-Chattanooga city pilot.

## Exit Criteria for MVP

- Mercury can scrape configured Chattanooga venues and post to Cable ingest endpoint.
- Cable persists deduplicated events and serves city/date queries.
- Apollo renders city event listings from Cable API only.
- Event pages emit valid `MusicEvent` structured data and are included in generated city/event sitemaps.
- Pi-hosted Cable/Postgres remains reachable from AWS Apollo via secure public API domain.
- Backup/restore and basic operational alerts are verified.

