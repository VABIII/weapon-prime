# Runbook

## Prerequisites

- .NET SDK 9.0+
- PostgreSQL 15+ (or compatible)
- Node.js 18+ (only if running Mercury)

## Clone and build Cable

From the `cable/` directory:

```bash
dotnet restore cable.sln
dotnet build cable.sln -c Debug
```

## Database

Start local Postgres (host port **5433** avoids conflict with Windows PostgreSQL on 5432):

```bash
docker compose up -d
```

Or one line without compose:

```bash
docker run -d --name cable-db -e POSTGRES_USER=vern -e POSTGRES_PASSWORD=BobMarley1981 -e POSTGRES_DB=cabledb -p 5433:5432 -v cable_pgdata:/var/lib/postgresql/data postgres:16-alpine
```

Use **`postgres:16-alpine`** — the `cable_pgdata` volume was initialized with Postgres 16.

1. Apply migrations (reads `CableApi/appsettings.json` by default):

```bash
dotnet run --project CableMigrate/CableMigrate.csproj
```

2. Verify tables exist: `Venue.Venues`, `Venue.VenueCityCodes`, `Venue.VenueAddress`, `Event.Events`.

## Configuration

1. Set `ConnectionStrings:DefaultConnection` in `CableApi/appsettings.Development.json`, user secrets, or environment variables.
2. Set **`Cable:IngestApiKey`** for non-development hosts (or Mercury will receive 401 on ingest).

Example user secrets:

```bash
cd CableApi
dotnet user-secrets set "Cable:IngestApiKey" "your-long-random-secret"
```

## Run API

```bash
dotnet run --project CableApi/CableApi.csproj
```

Note the listening URL from console output (e.g. `http://localhost:5265`).

## Smoke checks

```bash
curl -s http://localhost:5265/api/health
curl -s "http://localhost:5265/api/venues?cityCode=CHAT"
curl -s "http://localhost:5265/api/events?cityCode=CHAT"
```

## Ingest test (with API key)

```bash
curl -s -X POST http://localhost:5265/api/ingest/events \
  -H "Content-Type: application/json" \
  -H "X-Cable-Ingest-Key: your-long-random-secret" \
  -d "{\"events\":[{\"venueGuid\":\"11111111-1111-4111-8111-111111110001\",\"eventArtist\":\"Test\",\"eventDate\":\"2026-06-01\",\"eventLink\":\"https://example.com/test-show\"}]}"
```

## Mercury

Point Mercury at the same base URL and set `CABLE_INGEST_URL` and `CABLE_INGEST_API_KEY` (see [05-mercury-integration.md](./05-mercury-integration.md)).

## Rebuild after schema changes

```bash
dotnet build cable.sln
# Add new migration from CableDatabase project when models change:
dotnet ef migrations add <Name> --project CableDatabase/CableDatabase.csproj --startup-project CableApi/CableApi.csproj
dotnet run --project CableMigrate/CableMigrate.csproj -- -c "<connection-string>"
```

## Troubleshooting

| Issue | Check |
|-------|--------|
| 401 on ingest | `X-Cable-Ingest-Key` matches `Cable:IngestApiKey`; Production requires non-empty key. |
| Connection refused | PostgreSQL running; connection string host/port. |
| Empty venues | Migrations applied; seed migration `InsertVenueSeedData` present. |
