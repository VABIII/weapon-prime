# 13 — Infisical Secrets Vault

## Purpose

Centralized secrets for Cable, Mercury, MinIO, and ops tooling.

## Prerequisites

- Runbook 02
- Infisical CLI installed

## Local stack (optional overlay)

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && docker compose -f docker-compose.yml -f docker-compose.infisical.yml up -d
```

UI: http://localhost:8088

## Projects

| Project | Env | Use |
|---------|-----|-----|
| `clm-dev` | `dev` | Local |
| `clm-prod` | `prod` | T440 |

## Secret key list

See [13-secrets-catalog.md](../Synthesized/13-secrets-catalog.md) for exact key names.

## Run Cable with Infisical injection

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable" && ./scripts/infisical-run.sh dotnet run --project CableApi/CableApi.csproj
```

PowerShell:

```powershell
cd "C:\Users\tbeng\Desktop\weapon-prime\cable"; .\scripts\infisical-run.ps1 dotnet run --project CableApi/CableApi.csproj
```

Without CLI: use `appsettings.Development.json` and User Secrets (dev fallback).

## Config mapping examples

| Infisical key | ASP.NET config key |
|---------------|-------------------|
| `JWT_SIGNING_KEY` | `Jwt:SigningKey` |
| `CABLE_INGEST_API_KEY` | `Cable:IngestApiKey` |
| `MINIO_ACCESS_KEY` | `Minio:AccessKey` |
| `MINIO_SECRET_KEY` | `Minio:SecretKey` |

## Production bootstrap (Phase 5 — you perform)

1. Create admin account at T440 Infisical URL
2. Save encryption/recovery key offline
3. Create `clm-prod` project and import secrets from catalog
4. Create machine identity / service token per service
5. Start Compose stack with Infisical-injected env (no plaintext `/opt/cable/.env`)

## Verification

- Login to Infisical UI
- `infisical secrets` lists dev keys after seeding
- Cable starts with `Jwt:SigningKey` from injection (not empty)

## Failure recovery

- **CLI not logged in:** `infisical login`
- **Empty JWT key:** fall back to User Secrets until Infisical seeded
