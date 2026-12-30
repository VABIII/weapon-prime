# 05 — Mercury Scraper Guide

## Purpose

Run Mercury scrapers against Chattanooga venues and ingest into Cable.

## Prerequisites

- Runbooks 02–04 (Docker stack, Cable API running)
- **Windows local dev:** `cd mercury_redux && npm run install:browsers`
- **weapon-x (Ubuntu 26.04):** Playwright Docker — see [LAN test section](#lan-test-on-weapon-x-real-internet-scrapes) below (native Chromium not supported)

## Venue scraper keys (explicit)

| Key | Cable VenueGuid |
|-----|-----------------|
| signal | 11111111-1111-4111-8111-111111110001 |
| barkinglegs | 11111111-1111-4111-8111-111111110002 |
| barrelhouse | 11111111-1111-4111-8111-111111110003 |
| tivoli | 11111111-1111-4111-8111-111111110006 |
| caverns | 11111111-1111-4111-8111-111111110007 |

Walker (`...0005`) and Soldier (`...0004`) share the **Tivoli Foundation** calendar at `tivolichattanooga.com`. Mercury runs the `tivoli` scraper once; ingest maps each event’s `eventVenue` name to the correct Cable VenueGuid (no separate scrapers).

## Environment

Copy `.env.example` to `.env` and set:

```text
CABLE_BASE_URL=http://localhost:5265
CABLE_INGEST_API_KEY=dev-ingest-key-change-me
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=clm_minio
MINIO_SECRET_KEY=clm_minio_dev_secret
MINIO_POSTERS_BUCKET=clm-posters
MINIO_PUBLIC_BASE_URL=http://localhost:9000
```

Optional JWT (preferred over API key):

```text
MERCURY_SERVICE_EMAIL=mercury-service@chattlivemusic.local
MERCURY_SERVICE_PASSWORD=<from DevDataSeeder / Infisical>
```

## Commands

Full scrape + poster pipeline + Cable ingest:

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/mercury_redux" && npm run mercury:main
```

Single venue:

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/mercury_redux" && npm run mercury:signal
```

## Multi-day date ranges

Venues sometimes publish one listing for several consecutive days (for example Tivoli `February 3–4`). Mercury handles this in one place for **all** scrapers:

1. Scrapers store the **raw** date text from the page.
2. `BaseVenueScraper.finalizeEvents()` calls `DateNormalizer.expandEventDates()` to split ranges into one event per day, each normalized to `Month Day, Year`.
3. Cable ingest uses the same helper so a stray range string still becomes multiple `yyyy-MM-dd` ingest rows.

Run unit checks: `cd mercury_redux && npm run test:dates`.

## Verification

- Console shows `created=` / `updated=` from Cable ingest
- `docker exec cable-db psql -U vern -d cabledb -c "SELECT COUNT(*) FROM \"Event\".\"Events\";"`
- MinIO bucket `clm-posters` contains WebP objects after pipeline runs

## LAN test on weapon-x (real internet scrapes)

Mercury runs on the T440 (`192.168.40.186`), scrapes live venue websites over HTTPS, and ingests into local Cable + MinIO. See [lan_backend_test_env plan](../lan_backend_test_env_b116c45a.plan.md).

**Ubuntu 26.04 note:** Playwright does not ship Chromium for `ubuntu26.04-x64`. Use the Playwright Docker image instead of native `npm run install:browsers`.

**One-time setup on weapon-x:**

```bash
# mercury_redux already at /srv/clm/prod/compose/mercury_redux with .env configured
chmod +x /srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
docker pull mcr.microsoft.com/playwright:v1.56.0-noble
```

**`.env` on weapon-x** (Mercury and Docker share the host — use `localhost` for API/MinIO endpoint, LAN IP for poster URLs Apollo loads from Windows):

```text
CABLE_BASE_URL=http://localhost:5265
CABLE_INGEST_API_KEY=dev-ingest-key-change-me
MERCURY_SERVICE_EMAIL=mercury-service@chattlivemusic.local
MERCURY_SERVICE_PASSWORD=MercuryDevService123!
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=clm_minio
MINIO_SECRET_KEY=<match MINIO_ROOT_PASSWORD in hosting/config/.env.prod>
MINIO_POSTERS_BUCKET=clm-posters
MINIO_PUBLIC_BASE_URL=http://192.168.40.186:9000
```

Cable on weapon-x should run with `ASPNETCORE_ENVIRONMENT=Development` (see `cable-api.lan.env`) so the Mercury service account is seeded.

**Run full live scrape (Docker):**

```bash
/srv/clm/prod/compose/mercury_redux/scripts/run-mercury-docker.sh
```

Do **not** set `NODE_ENV=development` — it reduces scroll attempts and can miss events on infinite-scroll venues.

**Verify from Windows:**

```powershell
curl.exe http://192.168.40.186:5265/api/events
```

## Scheduler (T440 — you install)

Files in `mercury_redux/systemd/` (uses Docker wrapper script):

```bash
sudo cp /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.service /srv/clm/prod/compose/mercury_redux/systemd/mercury-scrape.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now mercury-scrape.timer
```
