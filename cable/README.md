# Cable

Cable is the backend boundary between:
- ingestion bots (Mercury) that collect and normalize event data, and
- the frontend (Apollo) that reads and displays event data.

Cable owns the API and the PostgreSQL data model. Ingestion writes into Cable, and frontend clients read from Cable. This keeps scraping logic and UI logic separate from storage, schema, and API contracts.

**Full platform documentation** (vision, architecture, data model, API contract, Mercury integration, runbook, expansion): [`docs/`](./docs/).

## Solution Layout

```text
cable/
  cable.sln
  CableApi/        # ASP.NET Core API host (read + protected write/admin/ops endpoints)
  CableDatabase/   # EF Core DbContext + migrations (PostgreSQL/Npgsql)
  CableMigrate/    # CLI runner to apply EF migrations
```

## Runtime Role in the Platform

- Mercury -> Cable:
  - Mercury publishes ingest payloads to Cable protected endpoints.
  - Cable validates, deduplicates, and persists data in PostgreSQL.
- Apollo -> Cable:
  - Apollo reads public event/city/venue endpoints from Cable.
  - Cable is the source of truth for event data returned to the UI.

## Prerequisites

- .NET SDK 9.0+
- PostgreSQL 15+ (or compatible)

## Configuration

`CableApi` reads connection strings from:
- `CableApi/appsettings.json` (`ConnectionStrings:DefaultConnection`), or
- environment variables (recommended for non-local environments)

Example connection string format:

```text
Host=localhost;Port=5433;Database=cabledb;Username=<user>;Password=<password>
```

## Operating Instructions (Local)

From the `cable/` directory:

0) Start PostgreSQL (Docker, host port 5433):

```bash
docker compose up -d
```

1) Restore dependencies

```bash
dotnet restore cable.sln
```

2) Build solution

```bash
dotnet build cable.sln -c Debug
```

3) Apply database migrations (uses `CableApi/appsettings.json`):

```bash
dotnet run --project CableMigrate/CableMigrate.csproj
```

4) Run API

```bash
dotnet run --project CableApi/CableApi.csproj
```

Swagger UI is available in Development mode when the API is running.

## Common Operations

- Rebuild after schema/API changes:

```bash
dotnet build cable.sln
```

- Check migration CLI options:

```bash
dotnet run --project CableMigrate/CableMigrate.csproj -- --help
```

## Notes for Bot and Frontend Teams

- Treat Cable as the contract layer:
  - Mercury should only depend on Cable ingest/admin endpoints.
  - Apollo should only depend on Cable read endpoints.
- Avoid direct DB access from Mercury or Apollo.
- Keep schema and API changes versioned through Cable migrations and API contracts first, then update bots/frontend clients.
