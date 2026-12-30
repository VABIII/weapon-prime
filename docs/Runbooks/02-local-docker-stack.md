# 02 — Local Docker Stack

## Purpose

Start Postgres, MinIO, and optional Infisical for local Cable development.

## Prerequisites

- Runbook 01 complete
- Docker Desktop running

## Services and ports

| Service | Container | Host port | Credentials (dev) |
|---------|-----------|-----------|-------------------|
| PostgreSQL 16 | `cable-db` | 5433 | user `vern`, password `BobMarley1981`, db `cabledb` |
| MinIO | `cable-minio` | 9000 API, 9001 console | `clm_minio` / `clm_minio_dev_secret` |
| Infisical (optional) | `infisical` | 8088 | see runbook 13 |

## Commands

From `cable/`:

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && docker compose up -d
```

Optional Infisical overlay:

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && docker compose -f docker-compose.yml -f docker-compose.infisical.yml up -d
```

Recreate Postgres only (preserve volume):

```bash
docker rm -f cable-db && docker run -d --name cable-db -e POSTGRES_USER=vern -e POSTGRES_PASSWORD=BobMarley1981 -e POSTGRES_DB=cabledb -p 5433:5432 -v cable_pgdata:/var/lib/postgresql/data postgres:16-alpine
```

**Use `postgres:16-alpine` only** — volume `cable_pgdata` is PG16.

## Verification

```bash
docker ps --filter name=cable-
PGPASSWORD=BobMarley1981 psql -h localhost -p 5433 -U vern -d cabledb -c "SELECT 1;"
curl -sf http://localhost:9000/minio/health/live
```

## Failure recovery

- **Password auth failed on 5432:** you are hitting Windows PostgreSQL — use port **5433**
- **PG version mismatch:** container logs show "incompatible with server" — switch image to `postgres:16-alpine`
