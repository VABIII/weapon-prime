# Platform architecture

## System context

```mermaid
flowchart LR
  subgraph ingest [Ingestion]
    Mercury[Mercury scrapers]
  end
  subgraph cable [Cable]
    API[CableApi]
    PG[(PostgreSQL)]
  end
  subgraph clients [Clients]
    Apollo[Apollo frontend]
    Other[Future consumers]
  end
  Mercury -->|"HTTPS POST ingest + API key"| API
  API --> PG
  Apollo -->|"HTTPS GET public read"| API
  Other --> API
```

## Trust boundaries

| Zone | Responsibility |
|------|------------------|
| Mercury | Browser automation, per-venue parsing, normalization to **ingest DTO** (see [04-api-contract.md](./04-api-contract.md)). Holds **ingest API key** as a secret. |
| Cable | Authentication for ingest, validation, deduplication, persistence, public read models. |
| PostgreSQL | Single store for `Venues`, `Events`, and city reference data. |
| Apollo | Read-only consumption of public JSON; no direct DB access. |

## Cable solution layout

| Project | Role |
|---------|------|
| `CableApi` | ASP.NET Core host, controllers, ingest auth. |
| `CableDatabase` | EF Core `DbContext`, entity models, migrations. |
| `CableMigrate` | CLI to apply EF migrations to a target connection string. |

## Configuration

- **Connection string**: `ConnectionStrings:DefaultConnection` in `CableApi/appsettings.json`, environment variables, or user secrets (recommended for secrets).
- **Ingest API key**: `Cable:IngestApiKey`. Mercury sends header `X-Cable-Ingest-Key`. If the key is **empty** and the host environment is **Development**, ingest is allowed without a key (local convenience). In **Production**, an empty key **rejects** all ingest requests.

## CORS

`Program.cs` registers a permissive `AllowAll` policy for development flexibility. Tighten origins before public production deployment.

## Observability

Use standard ASP.NET Core logging. Extend with Application Insights or OpenTelemetry when deploying to Azure or similar.

## Related documents

- Data layout: [03-data-model.md](./03-data-model.md)
- HTTP contract: [04-api-contract.md](./04-api-contract.md)
- Mercury wiring: [05-mercury-integration.md](./05-mercury-integration.md)
- Operations: [06-runbook.md](./06-runbook.md)
