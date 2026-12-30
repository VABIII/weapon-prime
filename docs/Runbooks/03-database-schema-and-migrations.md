# 03 — Database Schema and Migrations

## Purpose

Apply EF Core migrations to the local Postgres database.

## Prerequisites

- Runbook 02 — Postgres on localhost:5433

## Connection string

```text
Host=localhost;Port=5433;Database=cabledb;Username=vern;Password=BobMarley1981
```

Configured in `cable/CableApi/appsettings.json` as `ConnectionStrings:DefaultConnection`.

## Apply migrations

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && dotnet run --project CableMigrate/CableMigrate.csproj
```

Optional override:

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && dotnet run --project CableMigrate/CableMigrate.csproj -- -c "Host=localhost;Port=5433;Database=cabledb;Username=vern;Password=BobMarley1981"
```

## Add a new migration (model-first only)

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && dotnet ef migrations add <Name> --project CableDatabase/CableDatabase.csproj --startup-project CableApi/CableApi.csproj
```

Never hand-create migration files without EF tooling.

## Phase 0 schemas

| Schema | Tables |
|--------|--------|
| Venue | Venues, VenueAddress, VenueCityCodes |
| Event | Events |
| Auth | Users, RefreshTokens |
| Ops | ScrapeRuns, IngestBatches |

## Verification

```bash
docker exec cable-db psql -U vern -d cabledb -c "\dt Auth.*"
docker exec cable-db psql -U vern -d cabledb -c "\dt Ops.*"
```

## Rollback

Development: drop and recreate DB volume (destructive):

```bash
docker rm -f cable-db && docker volume rm cable_pgdata && docker compose up -d postgres && dotnet run --project CableMigrate/CableMigrate.csproj
```
