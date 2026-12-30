# 02 — Backend (Cable + Mercury)

## Purpose

Covers the Cable .NET solution structure, PostgreSQL domain model, authentication, API surface, implementation patterns, and the Mercury ingestion pipeline.

## Decisions locked in

- **3-project Cable split** — CableDatabase, CableApi, CableMigrate (Outpost-style layout).
- **Npgsql only** — drop SQL Server provider during split.
- **EF Core default** for migrations and writes; optional Dapper for hot reads later.
- **Vertical slices** — organize by feature (`Features/Ingest/`, `Features/Events/`), not giant Controllers folder.
- **Venue automation** — four states: `disabled`, `enabled`, `paused`, `error`; new venues default to `disabled`.
- **Idempotent ingest** — dedup key from venue + canonical title + start datetime.

## Cable solution layout

```mermaid
flowchart LR
  subgraph sln [cable.sln]
    DB[CableDatabase]
    API[CableApi]
    MIG[CableMigrate]
  end
  API --> DB
  MIG --> DB
```

| Project | Role |
|---------|------|
| `CableDatabase/` | Class library: `CableDbContext`, entities, `Migrations/` |
| `CableApi/` | Web host: `Program.cs`, features, appsettings, Swagger |
| `CableMigrate/` | Console: `dotnet run -- -c "<connection-string>"` applies migrations |

### Migrations workflow

```bash
dotnet ef migrations add InitialCreate \
  --project CableDatabase/CableDatabase.csproj \
  --startup-project CableApi/CableApi.csproj

dotnet run --project CableMigrate -- -c "<connection-string>"
```

CableApi keeps `Microsoft.EntityFrameworkCore.Tools`; CableMigrate uses McMaster CLI + `UseNpgsql` + `MigrationsAssembly("CableDatabase")`.

## Domain schema

### Core entities

| Entity | Purpose |
|--------|---------|
| `City` | Multi-city scope; slug, name, timezone |
| `Venue` | Venue metadata + automation fields |
| `Event` | Normalized show; dedup constraints |
| `ScrapeRun` | Mercury run metadata |
| `IngestBatch` | Batch ingest tracking + idempotency |
| `Users` | Identity for community features |
| `RefreshTokens` | JWT refresh rotation |

### Venue automation fields

- `is_scraper_enabled` (boolean)
- `automation_status` — `enabled` | `disabled` | `paused` | `error`
- `last_scrape_at`, `last_success_at`, `last_error_at`, `last_error_message`
- `scrape_frequency_minutes`, optional `next_scheduled_scrape_at`

### Venue automation state machine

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

**Transition rules:**

- Admin actions (`operatorEnable`, `operatorDisable`, `operatorPause`, `operatorResume`) via Cable admin API.
- Mercury raises `failureThresholdReached` (e.g. 5 consecutive failures); Cable persists transition.
- Only `enabled` venues with `is_scraper_enabled=true` are scheduled.
- Entering `error` sets `is_scraper_enabled=false`, records `last_error_at` and `last_error_message`.
- Production: operator acknowledgement required before `error → enabled`. Staging may allow auto-recovery.

**Failure policy (configurable globally + per-venue override):**

- `max_consecutive_failures`
- `cooldown_minutes`
- `auto_pause_after_error`

Community schema entities are documented in [04-community-and-messaging](04-community-and-messaging.md).

## Authentication and authorization

Self-managed JWT with role + scope claims.

| Scope | Used by |
|-------|---------|
| `ingest:write` | Mercury service account |
| `venues:automation:write` | Admin automation transitions |
| `ops:read` | Health/metrics/scrape diagnostics |
| `users:manage` | User administration |
| `boards:read` | Anonymous OK for public boards |
| `boards:write` | Post/reply on boards |
| `dm:read`, `dm:write` | Direct messaging |
| `media:upload` | Presigned upload requests |

**MVP:** admin-created users; self-registration optional later.

**Auth endpoints:** `POST /api/auth/login`, `refresh`, `logout`; `register` when enabled.

Audit log privileged actions and failed authorization attempts.

## API surface

### Public read (anonymous)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/cities` | List cities |
| GET | `/cities/{slug}/events` | City events (filters, pagination) |
| GET | `/venues/{id}/events` | Venue events |
| GET | `/venues?city={slug}&automationStatus={status}` | Venue list |
| GET | `/api/boards/venues/{venueGuid}/posts` | Venue board (public read) |
| GET | `/api/boards/events/{eventId}/posts` | Event board (public read) |

Public DTOs expose **browser-safe HTTPS image URLs** (absolute, no mixed content). See [05-media-and-storage](05-media-and-storage.md).

### Protected ingest

| Method | Path | Scope |
|--------|------|-------|
| POST | `/ingest/events/batch` | `ingest:write` |

Idempotency keys or natural-key upserts for Mercury retries.

### Protected admin

| Method | Path | Scope |
|--------|------|-------|
| PATCH | `/admin/venues/{id}/automation` | `venues:automation:write` |

### Protected ops

| Method | Path | Scope |
|--------|------|-------|
| GET | `/health` | Public or `ops:read` |
| GET | `/metrics` | `ops:read` |

Community write endpoints → [04-community-and-messaging](04-community-and-messaging.md).

### Cross-cutting

- RFC 7807 Problem Details for errors
- Correlation IDs on all requests
- API versioning (`/v1/...`) when Mercury/Apollo cannot ship in lockstep
- OpenAPI published from CableApi as contract artifact

## Implementation patterns

| Priority | Pattern |
|----------|---------|
| Structure | Vertical slices + thin endpoints |
| Reads vs writes | CQRS-light separation |
| Contracts | Versioned OpenAPI + Problem Details |
| Mercury reliability | Idempotent ingest + strong validation |
| ORM | EF Core default; Dapper trigger = complex read aggregations |

Optional later: outbox pattern, `IHostedService` for async post-ingest work, FluentValidation for ingest payloads.

## Mercury pipeline

```mermaid
flowchart LR
  scheduler[Scheduler] --> adapters[VenueAdapters]
  adapters --> normalizer[Normalizer]
  normalizer --> publisher[Publisher]
  publisher --> ingestApi[CableIngestAPI]
```

| Module | Responsibility |
|--------|----------------|
| `scheduler` | Cadence; query only `enabled` + `is_scraper_enabled=true` venues |
| `adapters` | Site-specific extraction per venue |
| `normalizer` | Timezone, date parsing, field canonicalization, dedup prep |
| `publisher` | Typed OpenAPI client → Cable ingest |

**Behaviors:**

- Authenticate with Mercury service account JWT (`ingest:write`).
- Retry with backoff; per-venue rate limiting.
- On failure threshold → propose `error` state via admin API.
- Post scrape-run metadata to ops endpoints.
- **Media:** download upstream poster images → upload to MinIO → send URL/object key in ingest payload. Details in [05-media-and-storage](05-media-and-storage.md).

## Mobile extensions

Phase 6+ native apps require device token registration and push dispatch — not part of web MVP. Full schema and endpoints → [09-mobile-app](09-mobile-app.md).

## Key file anchors

- `cable/CableApi/Program.cs`
- `cable/CableDatabase/CableDbContext.cs`
- `mercury_redux/src/mercury-orchestrator.ts`
- `mercury_redux/src/venue-scrapers/index.ts`
- `mercury_redux/src/cable-service.ts` (ingest; legacy Atlas path removed)

## Dependencies

- Community API extensions → [04-community-and-messaging](04-community-and-messaging.md)
- Media pipeline → [05-media-and-storage](05-media-and-storage.md)
- Deployment → [06-hosting-and-operations](06-hosting-and-operations.md)
- Mobile device/push API → [09-mobile-app](09-mobile-app.md)

## Open research

- [Moderation and legal](open-research/moderation-and-legal.md) — scraping TOS, UGC terms
