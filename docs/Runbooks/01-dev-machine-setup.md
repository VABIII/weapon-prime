# 01 — Dev Machine Setup

## Purpose

Install tools and clone/copy the workspace for local development.

## Prerequisites

- Windows 10/11 with admin for Docker Desktop

## Tools (explicit versions)

| Tool | Version | Install |
|------|---------|---------|
| .NET SDK | 9.0+ | https://dotnet.microsoft.com/download |
| Node.js | 20 LTS | https://nodejs.org |
| Docker Desktop | latest | https://www.docker.com/products/docker-desktop |
| Git | latest | https://git-scm.com |
| Infisical CLI | latest | https://infisical.com/docs/cli/overview |
| psql | optional | PostgreSQL client tools |

## Workspace

Clone the **weapon-prime** monorepo and open it in Cursor:

```bash
git clone git@github.com:VABIII/weapon-prime.git && cd weapon-prime && git checkout dev
```

Local path (example): `C:\Users\tbeng\Desktop\weapon-prime`

| Git | Value |
|-----|-------|
| Remote | `git@github.com:VABIII/weapon-prime.git` |
| Default branch | `dev` |
| Layout | Monorepo — `cable/`, `apollo-redux/`, `mercury_redux/`, `hosting/`, and `docs/` are directories in this repo (not submodules) |

Platform documentation lives in [`docs/`](../README.md) (runbooks, synthesized architecture, hosting guides).

## First build

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && dotnet restore cable.sln && dotnet build cable.sln -c Debug
```

## Verification

- `dotnet --version` shows 9.x
- `node --version` shows v20.x
- `docker ps` succeeds

## Failure recovery

- **Port 5433 in use:** see runbook 02 — use Docker Postgres on 5433, not Windows PG on 5432
- **EF tools mismatch:** `dotnet tool update -g dotnet-ef`
