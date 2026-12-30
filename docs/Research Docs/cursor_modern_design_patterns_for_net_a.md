> **Superseded** by [02-backend-cable-mercury](../Synthesized/02-backend-cable-mercury.md) (implementation patterns). Kept for history.

# Modern design patterns for .NET API and ORM
_Exported on 4/3/2026 at 21:37:10 EDT from Cursor (2.6.22)_

---

**User**

Can you give me some modern design patterns for .NET api and db orm solutions as options for the cable project I am setting up

---

**Cursor**

Reviewing the cable project setup so recommendations fit your context.



Your **Cable** README already sketches a solid split: **ASP.NET Core API**, **EF Core + Npgsql**, **PostgreSQL**, **.NET 9**, with a dedicated **CableDatabase** project and a migration runner. Below are **modern, practical patterns** you can mix and match—not a mandate to adopt all of them.

---

## API layer patterns

**1. Vertical slice architecture**  
Organize by *feature* (e.g. `Features/Ingest/`, `Features/Events/`) with handlers + endpoints + validation colocated, instead of a single giant `Controllers` folder. Fits Minimal APIs or controllers equally well and scales as Mercury/Apollo concerns grow.

**2. Thin endpoints, fat application layer**  
Endpoints only: bind HTTP → call a service/handler → map to DTOs. Keeps ingest validation, dedupe, and auth policy out of framework glue.

**3. CQRS *light***  
Separate **commands** (Mercury writes, admin) from **queries** (Apollo reads): different handlers, sometimes different shapes or even read-optimized queries. Full event sourcing is optional; for Cable, “command vs query” separation is often enough.

**4. API versioning + OpenAPI**  
Version ingest/read contracts (`/v1/...`) when Mercury/Apollo can’t ship in lockstep. Keep Swagger/OpenAPI as the contract artifact teams depend on.

**5. Problem Details (`RFC 7807`)**  
Consistent error shape for bots and the frontend; aligns with `ProblemDetails` in ASP.NET Core.

**6. Idempotency for ingest**  
For Mercury retries: idempotency keys or natural keys + upserts so duplicate posts don’t double-insert—fits your “deduplicates and persists” story.

**7. Health checks + readiness**  
Liveness vs readiness (DB connectivity) for orchestration and ops.

---

## Data access / ORM options (with PostgreSQL)

**A. EF Core (what you have)** — Still the mainstream choice for migrations, relationships, and a single model. Modern usage:

- **Compiled queries** or **split queries** where you need predictable SQL.
- **Interceptors** for auditing, soft deletes, multi-tenancy later.
- **Value converters / owned types** for clean domain vs column mapping.
- Optional: **EF Core 8+ JSON columns** on PostgreSQL where it fits.

**B. EF Core + Dapper (hybrid)**  
EF for migrations and transactional writes; Dapper (or raw SQL) for **heavy read paths** or reports Apollo might need. Common in “write model EF, read model tuned SQL” setups.

**C. Dapper-only (or mostly)**  
Maximum control and performance; you own SQL and migration story (often **FluentMigrator**, **DbUp**, or still **EF migrations** in a small project only for schema). More work for rich graphs of entities.

**D. LINQ-to-SQL replacements**  
Less common for new greenfield APIs; EF Core dominates for relational apps on .NET.

**E. Micro-ORM alternatives**  
**SqlKata** (query builder), **RepoDB**, etc.—niche compared to EF + Dapper for a typical API like Cable.

For **Cable specifically** (bounded API, relational events/venues/cities, team clarity), **EF Core as default** with optional **Dapper for hot reads** is a very common modern pattern.

---

## Cross-cutting patterns that pair well

- **`IHostedService` / background queue** for async post-ingest work if you outgrow synchronous requests.  
- **Outbox pattern** if you later publish events to a bus—less urgent on day one.  
- **Options pattern + validation** (`IValidateOptions<T>`) for connection strings and ingest settings.  
- **FluentValidation** or **data annotations + `IValidatableObject`** for ingest payloads.

---

## Summary matrix (quick pick)

| Priority | Pattern / tool |
|----------|----------------|
| Fit your repo as-is | EF Core + vertical slices + thin endpoints |
| Scale read traffic | CQRS-light + Dapper or raw SQL for reads |
| Contract stability | Versioned APIs + OpenAPI + Problem Details |
| Mercury reliability | Idempotent ingest + strong validation |

If you tell me whether you prefer **Minimal APIs vs controllers** and whether Apollo needs **complex filters/aggregations**, we can narrow this to one concrete “default stack” and one “when we add Dapper” trigger—still in Ask mode I can only advise, not change the repo.

