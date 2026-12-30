# 13 — Secrets Catalog

Central registry for Infisical keys used across Chatt Live Music. **Never commit secret values to git.**

## Infisical projects

| Project | Environment | Purpose |
|---------|-------------|---------|
| `clm-dev` | `dev` | Local Docker stack |
| `clm-prod` | `prod` | PowerEdge T440 production |

## Secret keys (exact names)

| Infisical key | Config / env mapping | Consumers |
|---------------|---------------------|-----------|
| `POSTGRES_PASSWORD` | Connection string password | postgres, CableMigrate, CableApi |
| `JWT_SIGNING_KEY` | `Jwt:SigningKey` | CableApi |
| `CABLE_INGEST_API_KEY` | `Cable:IngestApiKey` | CableApi, Mercury (dev fallback) |
| `MINIO_ROOT_USER` | MinIO container admin | MinIO |
| `MINIO_ROOT_PASSWORD` | MinIO container admin | MinIO |
| `MINIO_ACCESS_KEY` | `Minio:AccessKey` | CableApi |
| `MINIO_SECRET_KEY` | `Minio:SecretKey` | CableApi |
| `MERCURY_SERVICE_ACCOUNT_TOKEN` | Mercury bearer token (from login) | Mercury |
| `ADMIN_SEED_PASSWORD` | `Admin:SeedPassword` (dev only) | CableApi DevDataSeeder |
| `MERCURY_SEED_PASSWORD` | `Mercury:SeedPassword` (dev only) | CableApi DevDataSeeder |
| `CLOUDFLARE_TUNNEL_TOKEN` | cloudflared | T440 tunnel |
| `AWS_DEPLOY_ACCESS_KEY_ID` | deploy scripts | CI / manual S3 upload |
| `AWS_DEPLOY_SECRET_ACCESS_KEY` | deploy scripts | CI / manual S3 upload |
| `BACKUP_ENCRYPTION_KEY` | backup scripts | nightly cron |
| `FCM_SERVER_KEY` | push config | CableApi (Phase 6) |
| `APNS_KEY_ID` | push config | CableApi (Phase 6) |
| `APNS_TEAM_ID` | push config | CableApi (Phase 6) |
| `APNS_PRIVATE_KEY_P8` | PEM multiline | CableApi (Phase 6) |

## Load priority (runtime)

1. Infisical injection (`infisical run -- …`)
2. Environment variables / User Secrets
3. `appsettings.Development.json` (non-prod defaults only)
4. `appsettings.json` (non-secret defaults only)

## Dev seeded users (Development only)

| Email | Role | Default password source |
|-------|------|-------------------------|
| `admin@chattlivemusic.local` | Admin | `Admin:SeedPassword` or `ChangeMeDev123!` |
| `mercury-service@chattlivemusic.local` | ServiceAccount | `Mercury:SeedPassword` or auto-generated |

Store production passwords only in Infisical `clm-prod`.
