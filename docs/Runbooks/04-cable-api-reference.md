# 04 — Cable API Reference (Phase 0)

## Purpose

Auth, scopes, and Phase 0 endpoints with example requests.

## Base URL (local)

`http://localhost:5000` or port from `CableApi/Properties/launchSettings.json`

## Scopes

| Scope | Purpose |
|-------|---------|
| `ingest:write` | Mercury ingest |
| `venues:automation:write` | Admin venue automation |
| `ops:read` | Ops diagnostics |
| `media:upload` | Presigned upload requests |

## Auth

### Login (dev admin)

```bash
curl -s -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@chattlivemusic.local\",\"password\":\"ChangeMeDev123!\"}"
```

### Refresh

```bash
curl -s -X POST http://localhost:5000/api/auth/refresh -H "Content-Type: application/json" -d "{\"refreshToken\":\"<token>\"}"
```

## Public read

| Method | Path |
|--------|------|
| GET | `/api/cities` |
| GET | `/api/venues` |
| GET | `/api/events` |
| GET | `/api/health` |

## Ingest (JWT or dev API key)

JWT:

```bash
curl -s -X POST http://localhost:5000/api/ingest/events -H "Authorization: Bearer <access_token>" -H "Content-Type: application/json" -d "{\"events\":[]}"
```

Dev API key fallback (`appsettings.Development.json`):

```bash
curl -s -X POST http://localhost:5000/api/ingest/events -H "X-Cable-Ingest-Key: dev-ingest-key-change-me" -H "Content-Type: application/json" -d "{\"events\":[]}"
```

## Admin

```bash
curl -s -X PATCH http://localhost:5000/api/admin/venues/1/automation -H "Authorization: Bearer <admin_token>" -H "Content-Type: application/json" -d "{\"automationStatus\":1,\"isScraperEnabled\":true}"
```

## Media (Phase 0 scaffold)

```bash
curl -s -X POST http://localhost:5000/api/media/presign -H "Authorization: Bearer <token_with_media_upload>" -H "Content-Type: application/json" -d "{\"fileName\":\"photo.webp\"}"
```

## OpenAPI export

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/cable/scripts" && ./export-openapi.sh && ./generate-api-clients.sh
```
