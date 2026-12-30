# mercury_redux — Venue scrapers + Cable ingest

Playwright scrapers for Chattanooga venues. **Production path:** normalize events → POST to **Cable API** → upload posters to **MinIO**. Mercury must **not** write to Postgres directly.

**Canonical ops docs:**

- [Runbook 05 — Mercury scraper guide](../docs/Runbooks/05-mercury-scraper-guide.md)
- [Cable Mercury integration](../cable/docs/05-mercury-integration.md)
- weapon-x Docker: [`scripts/run-mercury-docker.sh`](scripts/run-mercury-docker.sh)

## Quick start (local dev)

Prerequisites: Cable API + Docker stack — [Runbook 02](../docs/Runbooks/02-local-docker-stack.md).

```bash
cd mercury_redux && npm install && npm run install:browsers
cp .env.example .env
npm run scrape:all
```

Set `CABLE_BASE_URL`, ingest key or Mercury service JWT, and MinIO vars per `.env.example`.

## Key paths

| Path | Role |
|------|------|
| `src/mercury-orchestrator.ts` | Scrape orchestration |
| `src/venue-scrapers/` | Per-venue adapters |
| `src/cable-service.ts` | Cable ingest client |
| `src/poster-pipeline.ts` | MinIO poster upload |

## weapon-x

Copy repo to `/srv/clm/prod/compose/mercury_redux/`, configure `.env`, run:

```bash
/srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
```

Optional timer: `systemd/mercury-scrape.timer` (see runbook 05).

## Legacy / dev-only

`src/database-helpers/` (SQLite, MongoDB, etc.) remains for experiments and tests. **Do not use** for production ingest — Cable is the source of truth.
