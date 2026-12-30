# 09 — Direct Messaging (Phase 3)

## Purpose

1:1 direct messages with inbox, thread UI, image/video attachments, and unread badge polling.

## Prerequisites

- Phase 2 community MVP (auth, presign upload)
- Runbook 08

## Dev accounts

| Email | Display name | Password |
|-------|--------------|----------|
| demo@chattlivemusic.local | Demo User | CommunityDev123! |
| demo2@chattlivemusic.local | Demo User Two | CommunityDev123! |

Use two browsers or incognito sessions to test a conversation end-to-end.

## API (auth required)

| Method | Path | Scope |
|--------|------|-------|
| GET | `/api/dm/conversations` | `dm:read` |
| POST | `/api/dm/conversations` | `dm:write` |
| GET | `/api/dm/conversations/{id}/messages?since=&page=&limit=` | `dm:read` |
| POST | `/api/dm/conversations/{id}/messages` | `dm:write` |
| PATCH | `/api/dm/conversations/{id}/read` | `dm:read` |

**Start conversation body:** `{ "otherUserEmail": "demo2@chattlivemusic.local" }` or `{ "otherUserId": "..." }`

**Send message body:** `{ "body": "Hello", "mediaIds": ["..."] }`

Opening a thread marks it read (`LastReadAt` on participant). Inbox polls every ~45s; thread every ~5s.

## Media limits (DM)

| Type | Max size |
|------|----------|
| JPEG, PNG, WebP | 15 MB |
| MP4, WebM | 100 MB |

Same presign flow as boards: `POST /api/media/presign` → PUT to MinIO → include `mediaIds` in message.

## Apollo routes

| Route | UI |
|-------|-----|
| `/messages` | Inbox + start new chat |
| `/messages/:conversationId` | Thread + composer |

Header shows **Messages** link with unread badge when signed in.

## Database

Migration: `Phase3_Messaging` — `Conversations`, `ConversationParticipants`, `Messages`, `MessageMedia`.

```bash
cd cable/CableMigrate && dotnet run
```

## Smoke test

```bash
TOKEN=$(curl -s -X POST http://localhost:5265/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"demo@chattlivemusic.local\",\"password\":\"CommunityDev123!\"}" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
curl -s -X POST http://localhost:5265/api/dm/conversations -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"otherUserEmail\":\"demo2@chattlivemusic.local\"}"
```

## Out of scope (Phase 4+)

- Group DMs
- Push notifications
- SignalR realtime

→ [04-community-and-messaging](../Synthesized/04-community-and-messaging.md)
