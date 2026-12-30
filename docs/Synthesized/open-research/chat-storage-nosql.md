# Chat Storage — NoSQL Evaluation

**Status:** Decided (PostgreSQL for MVP; documented escape hatch)

**Blocks:** Phase 2–3 community schema ([04-community-and-messaging](../04-community-and-messaging.md))

**Related:** [group-chat-design.md](group-chat-design.md), [realtime-updates.md](realtime-updates.md)

## Summary

The current plan stores all messages in **PostgreSQL** (`BoardPosts`, `DirectMessages`). At Chattanooga MVP scale, Postgres handles chat workloads easily. **Recommendation:** stay on PostgreSQL for MVP and Phase 3; add **table partitioning** if message volume grows; consider **MongoDB/Cosmos** only when trigger conditions below are met. **Redis** is a cache/pub-sub layer, not a durable message store.

---

## Access patterns

From [04-community-and-messaging](../04-community-and-messaging.md):

| Pattern | Frequency | PostgreSQL | NoSQL |
|---------|-----------|------------|-------|
| Paginated thread by `boardId` + `createdAt DESC` | High | Excellent (indexed) | Good (partition key = `boardId`) |
| DM inbox by `userId` | Medium | Good (join `ConversationParticipants`) | Good |
| Full-text search across messages | Low (post-MVP) | `tsvector` / GIN index | Atlas Search / Elasticsearch |
| Write burst (event night) | Spiky | OK with connection pooling | Theoretical advantage at very high QPS |
| Joins to Users, Venues, Events | High | **Strong advantage** | Requires denormalization |
| Self-host ops simplicity | MVP priority | **Single DB** | Second database to backup/monitor |
| Flexible payloads (reactions, edits, embeds) | Post-MVP | JSONB columns | Natural document fit |

**Key insight:** NoSQL becomes compelling at **high message volume**, **global sharding**, or **rich document payloads** — not at initial Chattanooga launch.

---

## Options scored

Score: 1 (poor) – 5 (excellent) for Cable MVP context.

| Option | Hosting | Ops | Joins | Scale | Flexibility | Self-host fit | **Total** |
|--------|---------|-----|-------|-------|-------------|---------------|-----------|
| **A — PostgreSQL only** | T440 | 5 | 5 | 3 | 4 (JSONB) | 5 | **22** |
| **B — Postgres + partitioning** | T440 | 4 | 5 | 4 | 4 | 5 | **22** |
| **C — MongoDB on T440** | T440 Docker | 3 | 2 | 4 | 5 | 4 | **18** |
| **D — MongoDB Atlas / Cosmos DB** | Cloud | 4 | 2 | 5 | 5 | N/A | **16** |
| **E — Redis Streams / Pub-Sub** | T440 optional | 4 | 1 | 4 | 3 | 4 | **16** (not durable) |
| **F — Hybrid: Postgres meta + blob msgs** | T440 | 2 | 3 | 3 | 3 | 3 | **14** |

### Option details

| Option | Pros | Cons |
|--------|------|------|
| **A — PostgreSQL only** | Single DB; ACID; EF Core ready; joins to Users/Venues/Events | Vertical scaling; hot partition on popular event boards |
| **B — PostgreSQL + partitioning** | Keeps relational model; partition by month or `boardId` | Migration complexity; still one engine |
| **C — MongoDB on T440** | Flexible documents; nested media refs | Second DB; backup scope; no native joins |
| **D — MongoDB Atlas / Cosmos DB** | Managed; geo-replication; auto-scale | Cost; latency to on-prem; split data plane |
| **E — Redis** | Fast fan-out; pairs with SignalR | **Not durable** — cache/queue only |
| **F — Hybrid blob store** | Unusual separation | Complicates queries; dual consistency |

---

## Recommendation

### MVP through Phase 3: **Option A — PostgreSQL only**

- Implement indexes from [04-community-and-messaging](../04-community-and-messaging.md): `(BoardId, CreatedAt DESC)`, `(ConversationId, CreatedAt DESC)`, `(UserId)` on participants
- Use **JSONB** columns on `BoardPosts` / `Messages` for future reactions and embeds without schema migration to NoSQL
- Add **`?since=` cursor** on list endpoints for efficient polling

### Growth path: **Option B — partitioning**

When `BoardPosts` or `Messages` exceeds **~5M rows** or p95 thread query > 200 ms:

- Partition `BoardPosts` by `boardId` hash or by month on `CreatedAt`
- Partition `Messages` by `ConversationId` or month
- No application-layer store change; EF Core queries unchanged with partition-aware indexes

### NoSQL migration triggers (Option C or D)

Consider MongoDB/Cosmos when **any** of:

| Trigger | Threshold |
|---------|-----------|
| Total messages | > **10M** rows |
| Hot board write rate | > **500 messages/min** sustained |
| p95 read latency | > **500 ms** after partitioning + index tuning |
| Payload complexity | Reactions, edits, threads require document model refactor anyway |
| Group chat event rooms | > **1000 messages/min** in single scope (see [group-chat-design.md](group-chat-design.md)) |

---

## Hybrid architecture (if NoSQL chosen later)

```mermaid
flowchart TB
  api[CableApi]
  pg[(PostgreSQL)]
  docStore[(DocumentStore)]
  minio[MinIO]

  api -->|users_boards_conversations_venues| pg
  api -->|message_documents| docStore
  api -->|media_metadata| pg
  api -->|binary_media| minio
```

### What stays relational (always)

- `Users`, `RefreshTokens`
- `Boards`, `Conversations` (metadata)
- `ConversationParticipants`
- `Venues`, `Events`
- `ModerationReports`, `PostMedia` metadata (MinIO keys)

### Message document shape (Mongo/Cosmos)

```json
{
  "_id": "msg_uuid",
  "conversationId": "conv_uuid",
  "boardId": "board_uuid",
  "authorId": "user_uuid",
  "body": "text",
  "mediaRefs": [{ "mediaId": "uuid", "mime": "image/webp" }],
  "createdAt": "ISO8601",
  "editedAt": null,
  "replyToId": null,
  "reactions": [{ "emoji": "🎸", "userId": "uuid" }]
}
```

**Partition key:** `conversationId` for DMs; `boardId` for board posts (separate collections or unified `Messages` with type discriminator).

### Redis role (Option E supplement)

| Use | Durable? |
|-----|----------|
| SignalR backplane | No |
| Rate limit counters | No |
| Presence / typing indicators | No |
| Unread count cache | No (rebuild from Postgres) |

Add Redis when adopting SignalR or group chat presence — not as primary message store.

---

## Group chat interaction

| Store | Group chat impact |
|-------|-------------------|
| PostgreSQL | Inbox via `ConversationParticipants` join; fine up to ~50 participants per group |
| MongoDB/Cosmos | Better for high-volume event-night rooms; embed participant list in conversation doc |
| Redis + Postgres | Redis for presence; Postgres for durable messages (recommended combo for live rooms) |

See [group-chat-design.md](group-chat-design.md).

---

## T440 / NAS hosting note

Running MongoDB on T440 alongside Postgres + MinIO increases RAM pressure — confirm installed RAM in iDRAC before adding a second engine, or run MongoDB on **NAS Docker**. Managed Atlas/Cosmos avoids on-prem ops but adds latency and cost.

---

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-06-06 | PostgreSQL for MVP | Sufficient for Chattanooga; JSONB for flexibility |
| 2026-06-06 | Partitioning escape hatch | Before NoSQL migration |
| 2026-06-06 | Redis for realtime only | Not durable message store |

## Next steps

1. Implement community schema in Postgres per Phase 2 migration
2. Add JSONB `metadata` column on `BoardPosts` / `Messages` for forward compatibility
3. Document partition migration runbook when triggers approached
4. Re-evaluate if group event-night rooms launch with >500 msg/min target
