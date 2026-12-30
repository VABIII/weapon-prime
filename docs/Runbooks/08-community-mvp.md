# 08 — Community MVP (Phase 2)

## Purpose

Run venue/event message boards with public read, authenticated post, image upload via MinIO presign, and basic moderation reports.

## Prerequisites

- Runbooks 02–04 (Docker Postgres + MinIO, Cable API)
- Phase 1 Apollo + Mercury ingest working

## Dev accounts

| Email | Password | Role |
|-------|----------|------|
| demo@chattlivemusic.local | CommunityDev123! | Community user (`boards:read`, `boards:write`, `media:upload`) |
| admin@chattlivemusic.local | ChangeMeDev123! | Admin (moderator delete) |

Passwords from `appsettings.Development.json` → `Community:SeedPassword`, `Admin:SeedPassword`.

## API surface

### Public read

| Method | Path |
|--------|------|
| GET | `/api/boards/venues/{venueGuid}/posts?page=&limit=` |
| GET | `/api/boards/events/{eventId}/posts?page=&limit=` |
| GET | `/api/boards/posts/{postId}` |

### Authenticated write

| Method | Path | Scope |
|--------|------|-------|
| POST | `/api/boards/venues/{venueGuid}/posts` | `boards:write` |
| POST | `/api/boards/events/{eventId}/posts` | `boards:write` |
| POST | `/api/boards/posts/{postId}/replies` | `boards:write` |
| PATCH/DELETE | `/api/boards/posts/{postId}` | author or Admin |
| POST | `/api/media/presign` | `media:upload` |
| POST | `/api/moderation/reports` | any authenticated user |

## Image upload flow

1. `POST /api/media/presign` with `{ fileName, contentType }` → `{ mediaId, uploadUrl }`
2. `PUT` file to `uploadUrl` (direct to MinIO)
3. `POST` board post with `{ body, mediaIds: [mediaId] }`

Allowed types: JPEG, PNG, WebP. Max 15 MB per image (client + server MIME check).

## Apollo routes

| Route | Purpose |
|-------|---------|
| `/login` | Sign in |
| `/venues/:slug` | Shows tab |
| `/venues/:slug/community` | Venue board |
| `/venues/:slug/events/:eventId/community` | Event discussion |

Boards poll every 5s while the tab is open.

## Rate limits

| Policy | Limit |
|--------|-------|
| `anonymous-read` | 100 requests/minute per IP |
| `authenticated-write` | 30 posts/uploads per hour per user |

## Database

Migration: `Phase2_CommunityMvp` — schema `Community` with `Boards`, `BoardPosts`, `PostMedia`, `UserMedia`, `ModerationReports`; `Auth.Users.DisplayName`.

Apply:

```bash
cd cable/CableMigrate && dotnet run
```

## Smoke test

```bash
curl -s http://localhost:5265/api/boards/venues/11111111-1111-4111-8111-111111110001/posts
TOKEN=$(curl -s -X POST http://localhost:5265/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"demo@chattlivemusic.local\",\"password\":\"CommunityDev123!\"}" | jq -r .accessToken)
curl -s -X POST http://localhost:5265/api/boards/venues/11111111-1111-4111-8111-111111110001/posts -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"body\":\"Hello from Phase 2\"}"
```

## Out of scope (Phase 3+)

- Direct messages (`/messages`)
- Video upload playback polish
- SignalR realtime
- Self-registration

→ [04-community-and-messaging](../Synthesized/04-community-and-messaging.md)
