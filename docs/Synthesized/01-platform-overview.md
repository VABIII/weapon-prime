# 01 — Platform Overview

## Purpose

Defines the Chatt Live Music platform vision, major components, and end-to-end architecture. Use this doc to orient before diving into backend, frontend, or ops details.

## Decisions locked in

- **Cable** is the single source of truth for events, venues, cities, users, and community data.
- **PostgreSQL** on **PowerEdge T440** stores all relational data; **MinIO** on the same host stores object media (posters + user uploads).
- **Public read, scoped write** — discovery endpoints are anonymous; ingest, admin, community write, and DMs require JWT auth.
- **Hybrid hosting (MVP)** — backend + data on T440 (LAN via Cisco 3560-CX); Apollo static site on AWS. Full self-host documented as a future path.
- **Contract-first** — OpenAPI from CableApi drives generated TypeScript clients for Mercury and Apollo.
- **UI preservation** — legacy Apollo discovery pages are ported with visual parity; social features are additive tabs/routes.

## Architecture

```mermaid
flowchart TB
  subgraph aws [AWS_Hybrid]
    apollo[ApolloTS]
  end
  subgraph mobile [MobileApps]
    ios[iOS_App]
    android[Android_App]
  end
  subgraph onprem [PowerEdgeT440]
    api[CableApi]
    pg[(PostgreSQL)]
    minio[MinIO]
  end
  mercury[MercuryTS] -->|ingest| api
  mercury -->|poster_upload| minio
  apollo -->|public_read| api
  apollo -->|auth_write| api
  apollo -->|media_GET| minio
  ios --> api
  android --> api
  ios --> minio
  android --> minio
  api --> pg
```

### Components

| Component | Role | Stack |
|-----------|------|-------|
| **CableDatabase** | EF Core entities, migrations | .NET 9 class library, Npgsql |
| **CableApi** | Public read + authenticated ingest/admin/community/ops | .NET 9 web API |
| **CableMigrate** | CLI migration runner | .NET 9 console |
| **mercury_redux** | Scrape, normalize, publish events to Cable | TypeScript + Playwright |
| **apollo-redux** | Event discovery + community UI (web) | React 19, TypeScript, MUI |
| **Mobile app** | iOS + Android native clients (Phase 6+) | Stack TBD — see open research |
| **MinIO** | S3-compatible object storage | Docker on T440 |

### Data flows

1. **Ingestion** — Mercury scrapes enabled venues → normalizes → POST batch ingest to Cable → optional poster upload to MinIO.
2. **Discovery** — Apollo reads public Cable endpoints → renders event/venue pages with API image URLs.
3. **Community** — Authenticated users post to venue/event boards; media uploads via presigned PUT to MinIO; DMs stored in Postgres.
4. **SEO** — Apollo emits JSON-LD and sitemaps for discovery pages; board pages `noindex` until moderation matures.

## MVP scope

### In scope

- Multi-city schema (Chattanooga pilot first)
- Cable 3-project split with JWT RBAC
- Mercury TypeScript rebuild with venue automation state machine
- Apollo TypeScript port with Cable API data source
- Venue/event message boards with photo upload
- 1:1 direct messaging
- MinIO for event posters and user media
- JSON-LD, sitemaps, Search Console workflow
- T440 data plane (Postgres + MinIO in Docker; Cable API on host/systemd today) + Cisco LAN + public Apollo (AWS target; Windows LAN dev today) + backups/monitoring

### Post-MVP (deferred)

- Self-registration with email verification
- Social login, MFA
- Group DMs / channels
- SignalR realtime (upgrade path exists — see open research)
- AI moderation
- City-prefixed routes (`/{citySlug}`) — flat URLs first
- Full self-host of Apollo (documented path, not MVP default)
- **Native mobile apps (iOS + Android)** — Phase 6+ after web MVP; push in Phase 6c → [09-mobile-app](09-mobile-app.md)

## Key file anchors

| Area | Path |
|------|------|
| Cable API host | `cable/CableApi/` |
| DB context | `cable/CableDatabase/CableDbContext.cs` |
| Mercury orchestrator | `mercury_redux/src/mercury-orchestrator.ts` |
| Venue scrapers | `mercury_redux/src/venue-scrapers/index.ts` |
| Cable ingest client | `mercury_redux/src/cable-service.ts` |
| Legacy Apollo (port source) | `apollo/src/` |
| Current Apollo | `apollo-redux/` |

## Dependencies

- Backend detail → [02-backend-cable-mercury](02-backend-cable-mercury.md)
- Community features → [04-community-and-messaging](04-community-and-messaging.md)
- Media → [05-media-and-storage](05-media-and-storage.md)
- Hosting → [06-hosting-and-operations](06-hosting-and-operations.md)
- Rollout → [08-delivery-roadmap](08-delivery-roadmap.md)
- Mobile apps → [09-mobile-app](09-mobile-app.md)

## Open research

- [City routing evolution](open-research/city-routing-evolution.md) — when to add `/{citySlug}` prefix
- [Full self-host migration](open-research/full-self-host-migration.md) — moving Apollo off AWS to T440
- [Mobile stack choice](open-research/mobile-stack-choice.md) — Expo vs Capacitor vs Flutter vs MAUI
