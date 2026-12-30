# Group Chat Design

**Status:** Decided (phased rollout; extends 1:1 MVP schema)

**Blocks:** Post-MVP messaging ([04-community-and-messaging](../04-community-and-messaging.md))

**Related:** [chat-storage-nosql.md](chat-storage-nosql.md), [realtime-updates.md](realtime-updates.md), [push-notifications.md](push-notifications.md)

## Summary

MVP ships **1:1 DMs only**. Group chat is deferred but should not require a separate messaging system. **Recommendation:** generalize `DirectMessages` → `Messages`, add `Conversation.type`, extend `ConversationParticipants` with roles — all in PostgreSQL. **Phase 4b (post-MVP):** event-scoped live threads first; **Phase 4c:** private group DMs (3–20 members).

---

## Group chat models compared

| Model | Example | Pros | Cons | Phase |
|-------|---------|------|------|-------|
| **Event-night room** | Live chat on event board during show | Natural fit; reuses board scope | Ephemeral vs persistent TBD | **4b first** |
| **Private group DM** | Friends planning a show (3–20) | Familiar UX (iMessage/WhatsApp) | Invite/membership management | **4c** |
| **Venue channel** | Persistent `#signal-music` | Community building | Moderation burden | 4c+ |
| **Role-based group** | Band + venue staff | Clear permissions | Niche; overlaps future roles | Deferred |

---

## Recommended phasing

```mermaid
flowchart LR
  p3[Phase3_1to1_DMs]
  p4b[Phase4b_EventLiveThreads]
  p4c[Phase4c_PrivateGroups]
  p4d[Phase4d_VenueChannels]

  p3 --> p4b
  p4b --> p4c
  p4c --> p4d
```

| Phase | Deliverable | Exit criteria |
|-------|-------------|---------------|
| **3 — Messaging MVP** | 1:1 DMs, video, polling | `/messages` functional |
| **4b — Event live threads** | High-refetch board mode or scoped group conversation per event | Live event page shows near-realtime thread |
| **4c — Private groups** | Create group, invite by link/username, 3–20 members | Group inbox + notifications |
| **4d — Venue channels** | Persistent venue-wide group (optional) | Moderation playbook in place |

---

## Schema extensions (PostgreSQL)

Minimal changes from [04-community-and-messaging](../04-community-and-messaging.md) MVP schema:

### `Conversations` (extend)

| Column | Type | Notes |
|--------|------|-------|
| `Type` | `direct` \| `group` \| `event_live` | `direct` = 1:1 MVP |
| `Title` | string, nullable | Group name; null for 1:1 |
| `AvatarUrl` | string, nullable | Group avatar MinIO key |
| `CreatedByUserId` | FK Users | Owner |
| `MaxParticipants` | int, default 20 | Configurable cap |
| `ScopeType` | `venue` \| `event` \| null | For event_live / venue channel |
| `ScopeId` | Guid/int, nullable | VenueGuid or EventId |
| `IsLocked` | bool | Moderator lock |

### `ConversationParticipants` (extend)

| Column | Type | Notes |
|--------|------|-------|
| `Role` | `owner` \| `admin` \| `member` | |
| `JoinedAt` | timestamp | |
| `LeftAt` | timestamp, nullable | Soft leave |
| `LastReadMessageId` | FK Messages, nullable | Unread cursor (already planned for 1:1) |

### `Messages` (rename from `DirectMessages`)

| Column | Type | Notes |
|--------|------|-------|
| `Id` | PK | |
| `ConversationId` | FK | |
| `AuthorUserId` | FK | |
| `Body` | text | |
| `CreatedAt` | timestamp | |
| `EditedAt` | nullable | |
| `DeletedAt` | nullable | Soft delete |
| `ReplyToMessageId` | nullable FK | Threading within group |

`PostMedia` pattern reused via `MessageMedia` join table (same MinIO presign flow).

### Indexes (add)

- `(ConversationId, CreatedAt DESC)` — thread pagination (existing)
- `(UserId, LeftAt)` on participants — active membership
- `(ScopeType, ScopeId)` on conversations — event/venue lookup

**1:1 compatibility:** `Type = direct` with exactly 2 participants; existing DM API unchanged.

---

## API additions (post-MVP)

### Group conversations (auth)

| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/dm/groups` | Create group `{ title, memberIds[] }` |
| POST | `/api/dm/groups/{id}/invite` | Invite link or add member |
| DELETE | `/api/dm/groups/{id}/members/{userId}` | Remove member (admin) |
| POST | `/api/dm/groups/{id}/leave` | Self leave |
| PATCH | `/api/dm/groups/{id}` | Update title/avatar (owner/admin) |
| GET | `/api/dm/conversations` | Extend to return `type`, `title`, participant count |

Existing message endpoints unchanged:

- `GET /api/dm/conversations/{id}/messages?since=`
- `POST /api/dm/conversations/{id}/messages`

### Event live thread (auth optional read, auth write)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/events/{eventId}/live-thread` | Get or create `event_live` conversation |
| POST | `/api/events/{eventId}/live-thread/messages` | Post during event window |

Alternative: treat event board with `refetchInterval: 2000` as "live enough" without separate conversation type — **simpler Phase 4b**; promote to `event_live` conversation if board post rate exceeds polling UX.

---

## Feature concerns

| Concern | Approach |
|---------|----------|
| **Membership** | Phase 4c: invite link (signed token, 7-day expiry) + add-by-username |
| **Read receipts** | Per-participant `LastReadMessageId`; expose unread count in inbox |
| **Notifications** | Fan-out to N devices → [push-notifications.md](push-notifications.md); web: polling 5s when group thread focused |
| **Media in groups** | Same presign flow; quota per conversation (e.g. 500 MB) |
| **Moderation** | Report message; owner/admin remove member; platform moderator lock group |
| **Realtime** | SignalR `JoinConversation(conversationId)` → [realtime-updates.md](realtime-updates.md); MVP groups use faster polling (3–5s) |
| **Rate limits** | 30 messages/min/user in groups; 10/min in event_live during peak |

---

## Realtime and storage interaction

| Approach | Event-night room | Private group |
|----------|------------------|---------------|
| **Polling (MVP+)** | Board refetch 3s | DM refetch 5s |
| **SignalR** | `JoinBoard` or `JoinConversation` | `JoinConversation` |
| **Postgres** | Sufficient to ~500 msg/min/board | Sufficient to ~50 members |
| **NoSQL trigger** | If single event >1000 msg/min sustained | Unlikely before 4c scale |

See [chat-storage-nosql.md](chat-storage-nosql.md).

---

## Frontend routes (additions)

| Route | Access | Phase |
|-------|--------|-------|
| `/messages/new-group` | Auth | 4c |
| `/messages/groups/{conversationId}` | Auth | 4c |
| `/venues/{slug}/events/{eventId}/live` | Public read / auth write | 4b (optional) |

Reuse `BoardThreadList` / bubble UI components from DM thread where possible.

---

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-06-06 | Schema generalization | `Messages` + `Conversation.type`; no separate group system |
| 2026-06-06 | Phase 4b before 4c | Event live threads extend boards before private groups |
| 2026-06-06 | PostgreSQL for groups | Partition if event room exceeds 500 msg/min sustained |

## Next steps

1. Ship Phase 3 with `Messages` table name (not `DirectMessages`) even for 1:1 — avoids rename migration
2. Include `Conversation.Type` column in Phase 3 migration defaulting to `direct`
3. Prototype event board 3s polling during pilot event; measure post rate
4. Design invite link token format before Phase 4c
