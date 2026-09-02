# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Multi-component live music events discovery platform for Chattanooga (and future cities). Four sub-projects live in the repo root:

| Directory | Role |
|---|---|
| `cable/` | .NET 9 ASP.NET Core backend API + PostgreSQL via EF Core |
| `apollo/` | Legacy React 18 frontend (reference only, being ported) |
| `apollo-redux/` | Active React 19 + TypeScript frontend (Vite) |
| `mercury/` | Playwright test framework for scraping validation |
| `mercury_redux/` | TypeScript venue scraper + orchestrator (sends data to Cable) |
| `Project Docs/` | Architecture decisions and roadmap docs |

## Commands

### Cable (backend)

```bash
cd cable
dotnet restore cable.sln
dotnet build cable.sln
dotnet run --project CableApi/CableApi.csproj          # API at http://localhost:5265, Swagger UI in dev
dotnet run --project CableMigrate/CableMigrate.csproj -- -c "<connection-string>"  # Apply EF migrations
```

Default connection string (appsettings.json): `Host=localhost;Port=5433;Database=cabledb;Username=vern;Password=BobMarley1981` (Docker Postgres on host port 5433; Windows PostgreSQL uses 5432)

### Apollo Redux (active frontend)

```bash
cd apollo-redux
npm install
npm run dev        # Vite dev server at http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint       # typescript-eslint
npm run preview
```

### Apollo (legacy, read-only reference)

```bash
cd apollo
npm run dev        # Same Vite setup but JSX, not TSX
```

### Mercury Redux (venue scraper)

Requires a `.env` file in `mercury_redux/` — see `src/config.ts` for all variables. Key ones: `CABLE_BASE_URL`, `CABLE_INGEST_API_KEY`, `DB_*` for PostgreSQL.

```bash
cd mercury_redux
npm install
npm run install:browsers

# Scrape individual venues and send to Cable
npm run mercury:caverns
npm run mercury:signal
npm run mercury:tivoli
npm run mercury:barrelhouse
npm run mercury:barking-legs
npm run mercury:main          # All venues

# Raw scrape without Cable ingest
npm run scrape:caverns
npm run scrape:all

# Tests
npm test
npm run test:caverns
npm run test:scraping
npm run test:validation
npm run report                # Open Playwright HTML report
```

### Mercury (Playwright test framework)

```bash
cd mercury
npm install
npm run test
npm run test:ui               # Interactive Playwright UI
npm run test:headed
npm run test:debug
npm run report
```

## Architecture

### Data flow

```
mercury_redux (scrapers)
    |  POST /ingest/events/batch  (ingest:write JWT scope)
    v
Cable API (ASP.NET Core)
    |  reads/writes
    v
PostgreSQL (EF Core)
    ^
    |
Apollo (React frontend)  <-->  Cable public read endpoints
    ^
    |
MinIO (S3-compatible object storage for posters + user media)
```

### Cable internals

`CableApi/` is the web host; `CableDatabase/` is the EF Core library (models + migrations); `CableMigrate/` is a CLI runner for applying migrations. The API uses `RequireIngestApiKeyFilter` for Mercury-facing batch ingest routes, and self-managed JWT with RBAC scopes (`ingest:write`, `boards:write`, `dm:write`, `media:upload`, `venues:automation:write`, `ops:read`) for everything else.

Core EF entities: **City**, **Venue**, **Event** (deduplicated by venue + title + date), **User**, **VenueBoard**, **EventBoard**, **DirectMessage**, **ScrapeRun**, **IngestBatch**.

### Apollo Redux routing

Routes are defined in `src/routing/routes.tsx` with metadata (SEO, auth, noindex) in `src/routing/routeMeta.ts`. Auth-gated pages use `src/routing/guards/RequireAuth.tsx`. Layouts live under `src/layouts/`; pages under `src/pages/{discovery,community,auth,messages}/`.

The legacy `apollo/` project is the source of truth for existing UI — components should be ported to `apollo-redux/` as TypeScript with MUI.

### Mercury Redux scraper pattern

Each venue scraper extends `src/venue-scrapers/base.ts`. The orchestrator (`src/mercury-orchestrator.ts`) runs all scrapers, normalizes output via `src/cable-ingest-mapper.ts`, and POSTs to Cable. Multiple storage backends (SQLite, PostgreSQL, MongoDB, MSSQL, JSON/CSV) are abstracted in `src/database-helpers/`. Scraped data lands in `./data/` locally.

### Hosting

Backend (Cable + PostgreSQL + MinIO) runs on a Dell EMC PowerEdge T440 (LAN via Cisco Catalyst 3560-CX). Frontend (Apollo) is deployed as a static site to AWS. See `Project Docs/Synthesized/06-hosting-and-operations.md` for full topology.

## Key configuration files

- `cable/CableApi/appsettings.json` — connection string, ingest API key placeholder
- `mercury_redux/src/config.ts` — all scraper + DB + Cable settings, env var overrides
- `apollo-redux/vite.config.ts`, `tsconfig.json`, `eslint.config.js` — frontend tooling
- `Project Docs/` — authoritative architecture decisions; read before making structural changes
