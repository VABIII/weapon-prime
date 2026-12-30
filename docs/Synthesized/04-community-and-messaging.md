# 04 — Community and Messaging

## Purpose

Defines venue/event message boards, direct messaging, user photo/video upload, moderation MVP, and the backend Community schema — the social layer on top of event discovery.

## Decisions locked in

- **Public read, auth write** — anyone reads boards; login required to post, upload, or DM.
- **One board per scope** — one venue board, one event board (`scopeType` + `scopeId`).
- **Threaded replies** — `BoardPosts` with optional parent post ID.
- **1:1 DMs only (MVP)** — group channels deferred; schema designed for extension. See [open-research/group-chat-design.md](open-research/group-chat-design.md).
- **PostgreSQL for messages (MVP)** — NoSQL escape hatch documented. See [open-research/chat-storage-nosql.md](open-research/chat-storage-nosql.md).
- **Direct MinIO upload** — presigned PUT; large files never through Cable API body.
- **Near-realtime MVP default** — TanStack Query polling (Option B); SignalR upgrade path exists.

## Architecture

```mermaid
flowchart TB
  apollo[ApolloTS]
  api[CableApi]
  pg[(PostgreSQL)]
  minio[MinIO]

  apollo -->|public_read_boards| api
  apollo -->|auth_write_posts_dm| api
  apollo -->|presigned_PUT_then_GET| minio
  api --> pg
  api -->|presign| minio
```

## Message boards

### Venue boards

- Route: `/venues/{slug}/community`
- UI: Community tab on venue detail page
- Components: `BoardPanel`, `CommunityBoardLayout`, `ReportButton` (`apollo-redux/src/components/community/`)

### Event boards

- Route: `/venues/{slug}/events/{eventId}/community`
- Access: link from event card ("Discussion (12)")
- Same components, scoped to `eventId`

### Behavior

- Paginated thread list; author avatar, timestamp, text, image/video grid
- Anonymous users see collapsed composer: "Sign in to post or share photos"
- Poll for new posts every 3–10s while tab focused

**Mobile:** same board/DM API; native camera/gallery picker for uploads → [09-mobile-app](09-mobile-app.md).

## Direct messaging

| Route | UI |
|-------|-----|
| `/messages` | Inbox — conversation list, last preview, unread badge |
| `/messages/{conversationId}` | Thread — bubbles, text + media, compose bar |

- Always auth-only
- Unread badges via polling (30–60s for inbox MVP)
- Start or find existing 1:1 via `POST /api/dm/conversations`

## Photo and video upload

Attached to board posts via `PostMedia` (not a separate gallery entity).

**Client flow:**

1. Validate type/size client-side
2. `POST /api/media/presign` → presigned PUT URL + `mediaId`
3. PUT file directly to MinIO (progress bar, thumbnail preview)
4. Submit post with `mediaIds[]` in body

**Limits (MVP):** 15 MB image upload; 100 MB video; 60 s duration cap (1080p H.265 recommended). Tier details → [open-research/media-compression-and-4k.md](open-research/media-compression-and-4k.md).

Storage layout → [05-media-and-storage](05-media-and-storage.md).

## Backend schema (Community)

| Entity | Purpose |
|--------|---------|
| `Users` | Display name, email, password hash, avatar URL |
| `RefreshTokens` | JWT refresh rotation |
| `Boards` | `scopeType`: `venue` \| `event`; `scopeId`: VenueGuid or EventId |
| `BoardPosts` | Author, body, parent post ID, soft-delete, timestamps |
| `PostMedia` | FK to post; MinIO keys (original, display, thumb), mime, dimensions |
| `Conversations` | DM thread; `type`: `direct` (MVP) \| `group` \| `event_live` (post-MVP) |
| `ConversationParticipants` | User + conversation + last read cursor; `role`, `joinedAt`, `leftAt` (group post-MVP) |
| `Messages` | FK to conversation; author, body, media attachments (MVP: 1:1 only) |
| `ModerationReports` | Reporter, target, status |

**Indexes:** `(BoardId, CreatedAt DESC)`, `(ConversationId, CreatedAt DESC)`, `(UserId)` for inbox.

## API surface

### Public (anonymous)

| Method | Path |
|--------|------|
| GET | `/api/boards/venues/{venueGuid}/posts?page=&limit=` |
| GET | `/api/boards/events/{eventId}/posts?page=&limit=` |
| GET | `/api/boards/posts/{postId}` |

### Authenticated

| Method | Path |
|--------|------|
| POST | `/api/boards/venues/{venueGuid}/posts` |
| POST | `/api/boards/events/{eventId}/posts` |
| POST | `/api/boards/posts/{postId}/replies` |
| PATCH/DELETE | `/api/boards/posts/{postId}` (author or moderator) |
| POST | `/api/media/presign` |
| GET | `/api/dm/conversations` |
| GET | `/api/dm/conversations/{id}/messages?since=` |
| POST | `/api/dm/conversations` |
| POST | `/api/dm/conversations/{id}/messages` |

### Moderation (moderator role)

| Method | Path |
|--------|------|
| POST | `/api/moderation/reports` |
| GET/PATCH | `/api/moderation/reports/{id}` |

### Optional realtime (post-MVP)

SignalR hub: `JoinBoard`, `LeaveBoard`, `ReceiveMessage`, `ReceiveDm` — see open research.

## Moderation MVP

- Report button on posts/messages
- Rate limits per IP (anonymous read) and per user (post/upload)
- Moderator role for takedowns
- Terms of use on register
- Board pages `noindex` until quality gates met

## Risks and mitigations

| Risk | Mitigation |
|------|------------|
| UGC spam | Auth to post, rate limits, report flow |
| Home bandwidth (video) | Size/duration caps, direct MinIO upload |
| UI regression on port | Screenshot comparison per route |
| Legal (crowd photos) | ToS + takedown process |

## Group chat (post-MVP draft)

Phased after Phase 3 1:1 DMs. Full design → [open-research/group-chat-design.md](open-research/group-chat-design.md).

| Phase | Feature |
|-------|---------|
| **4b** | Event-scoped live threads (fast board polling or `event_live` conversation) |
| **4c** | Private group DMs (3–20 members, invite links) |
| **4d** | Persistent venue channels (optional) |

**API additions (4c+):** `POST /api/dm/groups`, `POST /api/dm/groups/{id}/invite`, member management. Message endpoints unchanged.

## Deferred (post-MVP)

- Group DMs / channels (schema ready; see group-chat design)
- Push notifications (native mobile Phase 6c → [09-mobile-app](09-mobile-app.md))
- Self-registration with email verification
- Live streaming
- AI moderation
- Federation with Discord/Reddit

## Dependencies

- JWT auth → [02-backend-cable-mercury](02-backend-cable-mercury.md)
- Media presign/upload → [05-media-and-storage](05-media-and-storage.md)
- Frontend routes/UI → [03-frontend-apollo](03-frontend-apollo.md)
- Mobile apps → [09-mobile-app](09-mobile-app.md)

## Open research

- [Media compression and 4K](open-research/media-compression-and-4k.md) — upload limits, video tiers
- [Chat storage (NoSQL evaluation)](open-research/chat-storage-nosql.md) — PostgreSQL MVP; migration triggers
- [Group chat design](open-research/group-chat-design.md) — schema, API, phasing
- [Realtime updates](open-research/realtime-updates.md) — SignalR vs polling vs async
- [Moderation and legal](open-research/moderation-and-legal.md) — UGC terms, takedown workflow
