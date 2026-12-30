> **Superseded** by [02-backend-cable-mercury](../Synthesized/02-backend-cable-mercury.md). Kept for history.

---
name: Multi-project cable solution
overview: "Restructure the single-root `cable` web project into a three-project solution mirroring Outpost: a class library for EF Core + migrations, a web API host, and a console app that applies migrations via a connection-string flag (using Npgsql to match your existing connection strings)."
todos:
  - id: create-database-lib
    content: "Add CableDatabase class library (net9): EF Core + Npgsql + Design; add CableDbContext (+ entities when ready)"
    status: pending
  - id: create-api-project
    content: "Add CableApi web project: move Program, Controllers, Properties, appsettings; ProjectReference + DbContext registration + EF Tools"
    status: pending
  - id: create-migrate-exe
    content: "Add CableMigrate console: McMaster CLI, UseNpgsql + MigrationsAssembly(CableDatabase), Database.Migrate()"
    status: pending
  - id: update-sln-cleanup
    content: Update cable.sln for three projects; remove root cable.csproj; verify dotnet build and dotnet ef workflow
    status: pending
isProject: false
---

# Multi-project solution (Outpost-style) for cable

## Reference pattern (Outpost)


| Project                                                                                               | Role                                                                                                  |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [OutpostDatabase](c:/Users/Trey/Desktop/FutureCapital/outpost/OutpostDatabase/OutpostDatabase.csproj) | Class library: `DbContext`, entities, `Migrations/`; EF Core + `Microsoft.EntityFrameworkCore.Design` |
| [OutpostApi](c:/Users/Trey/Desktop/FutureCapital/outpost/OutpostApi/OutpostApi.csproj)                | Web host: `<ProjectReference>` to database project only                                               |
| [OutpostMigrate](c:/Users/Trey/Desktop/FutureCapital/outpost/OutpostMigrate/Program.cs)               | `OutputType` exe: CLI `-c                                                                             |


Outpost also has **OutpostAdmin**, **OutpostDBHelpers**, and **OutpostApiTest**; your request only needs the **database + API + migrate** trio.

## Current cable state

- Single project: [cable.csproj](C:/Users/tbeng/Desktop/weapon-prime/cable/cable.csproj) (`Microsoft.NET.Sdk.Web`, net9.0).
- [Program.cs](C:/Users/tbeng/Desktop/weapon-prime/cable/Program.cs): commented `X23DbContext` registration and `Migrate()` — **no live `DbContext` in source yet**.
- [appsettings.json](C:/Users/tbeng/Desktop/weapon-prime/cable/appsettings.json): **PostgreSQL** (`Host=...` / Npgsql-style) — align the database project with **Npgsql.EntityFrameworkCore.PostgreSQL**, not SQL Server (you currently reference both providers on one csproj; the split is a good time to **drop SqlServer** unless you explicitly need it).

## Target layout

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



Suggested folders (same flat shape as Outpost):

- `CableDatabase/` — class library
- `CableApi/` — web app (move `Program.cs`, `Controllers/`, `Properties/`, `appsettings*.json`, sample types like `WeatherForecast.cs`)
- `CableMigrate/` — console app
- Root: [cable.sln](C:/Users/tbeng/Desktop/weapon-prime/cable/cable.sln) updated to list the three projects; **remove** the root-level `cable.csproj` after files move (avoid duplicate web projects).

## Project definitions

**1. `CableDatabase/CableDatabase.csproj`**

- `Microsoft.NET.Sdk`, `net9.0`
- Packages: `Microsoft.EntityFrameworkCore`, `Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.Design` (with `PrivateAssets` like Outpost)
- Contents: `CableDbContext` (or your final name), entity classes, and future `Migrations/`
- Namespace: e.g. `Cable.Database` or `CableDatabase.Models` — pick one and use it consistently in Migrate + API

**2. `CableApi/CableApi.csproj`**

- `Microsoft.NET.Sdk.Web`, `net9.0`
- `ProjectReference` → `..\CableDatabase\CableDatabase.csproj`
- Move web-only packages from current [cable.csproj](C:/Users/tbeng/Desktop/weapon-prime/cable/cable.csproj): Newtonsoft, Swashbuckle, etc.
- Keep `**Microsoft.EntityFrameworkCore.Tools**` on the API project so `dotnet ef` can use the API as startup project while emitting migrations into the database assembly (see commands below).
- Register `AddDbContext<CableDbContext>(opts => opts.UseNpgsql(Configuration.GetConnectionString("DefaultConnection")))` in `Program.cs` when the context exists.

**3. `CableMigrate/CableMigrate.csproj`**

- `OutputType` = `Exe`, `net9.0`
- `ProjectReference` → `..\CableDatabase\CableDatabase.csproj`
- Package: `**McMaster.Extensions.CommandLineUtils**` (use a current version compatible with net9)
- `**Program.cs**`: mirror [OutpostMigrate/Program.cs](c:/Users/Trey/Desktop/FutureCapital/outpost/OutpostMigrate/Program.cs) but replace `UseSqlServer` with `**UseNpgsql**`, and set `MigrationsAssembly("CableDatabase")` (must match the **assembly name** of the database project). Optionally set `MigrationsHistoryTable` if you want a custom schema/name like Outpost’s `MigrationHistory` / `EntityFramework`; otherwise PostgreSQL defaults are fine.

## DbContext and migrations workflow

Because there is no checked-in context yet:

1. Add a minimal `**CableDbContext`** in `CableDatabase` (constructor taking `DbContextOptions<CableDbContext>` plus `OnModelCreating` as needed).
2. From repo root (example):
  `dotnet ef migrations add InitialCreate --project CableDatabase/CableDatabase.csproj --startup-project CableApi/CableApi.csproj`
3. Apply at runtime either:
  - `**dotnet run --project CableMigrate -- -c "<connection-string>"`**, or  
  - `dotnet ef database update` during development.

Ensure `**CableDbContext`** includes a parameterless constructor or an `**IDesignTimeDbContextFactory<CableDbContext>`** in the database project if tooling needs it without the web host (optional; many teams rely on `--startup-project CableApi` only).

## Solution file

Update [cable.sln](C:/Users/tbeng/Desktop/weapon-prime/cable/cable.sln): add three projects with new GUIDs and configuration entries (copy structure from [Outpost.sln](c:/Users/Trey/Desktop/FutureCapital/outpost/Outpost.sln)). Optionally add a **Solution Items** folder for `.gitignore` / `README` like Outpost.

## Housekeeping

- **Secrets**: [appsettings.json](C:/Users/tbeng/Desktop/weapon-prime/cable/appsettings.json) contains credentials; after the move, prefer **User Secrets** or environment variables for the API and pass `-c` from a secure store for Migrate (no code change required for the split itself, but worth doing in the same pass).
- **IDE / launch**: Move [Properties/launchSettings.json](C:/Users/tbeng/Desktop/weapon-prime/cable/Properties/launchSettings.json) under `CableApi`; add a **launch profile** for `CableMigrate` if you want one-click migrate from Visual Studio.
- **Build verification**: `dotnet build cable.sln` after the restructure.

## What we are not doing (unless you ask)

- Outpost’s **OutpostAdmin**, **OutpostDBHelpers**, **OutpostApiTest** — not part of this scope.
- Renaming the solution file from `cable.sln` (can stay as-is).

