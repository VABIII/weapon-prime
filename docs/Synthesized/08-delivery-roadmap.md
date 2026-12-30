# 08 — Delivery Roadmap

## Purpose

Single phased rollout plan with dependency order, MVP exit criteria, and approximate timeline. Replaces duplicate phase lists from earlier planning docs.

## Decisions locked in

- **Chattanooga first** — pilot city before onboarding additional cities.
- **Incremental delivery** — contract-first OpenAPI; each phase has explicit exit criteria.
- **Community after core platform** — boards and DMs build on working ingest + Apollo port.

## Dependency flow

```mermaid
flowchart TB
    f1[Cable split and schema] --> f2[Auth and OpenAPI]
    f2 --> c1[Mercury pipeline]
    f2 --> c2[Apollo UI port]
    c1 --> c3[MinIO poster pipeline]
    c2 --> s1[Boards MVP]
    c2 --> l1[SEO and sitemaps]
    s1 --> s2[DMs and user media]
    s1 --> l2[T440 deploy and pilot]
    s2 --> m1[Mobile discovery 6a]
    l2 --> m1
    m1 --> m2[Mobile community 6b]
    m2 --> m3[Push and store 6c-6d]
```

Parallel tracks after Apollo UI port: community work (boards → DMs), launch prep (SEO, pilot), and mobile (after Phase 5) overlap where capacity allows.

## Phase summary

| Phase | Deliverables | Exit criteria |
|-------|--------------|---------------|
| **0 Foundation** | Cable 3-project split, Postgres schema, JWT, MinIO provisioned | `dotnet build`; migrations apply; auth issues tokens |
| **1 Core platform** | Mercury ingest, Apollo UI port, poster URLs from MinIO | End-to-end Chattanooga events in Apollo |
| **2 Community MVP** | Venue/event boards, image upload, basic moderation | Public read + auth post works on T440 |
| **3 Messaging** | DMs, video upload, unread polling | `/messages` functional |
| **4 Discovery** | JSON-LD, sitemaps, Search Console | Valid structured data; sitemap submitted |
| **5 Ops hardening** | Backups, monitoring, Chattanooga pilot gates | Restore drill passed; quality gates met |
| **6 Mobile** | iOS + Android apps (6a–6d) | TestFlight/internal track → store release with push | 

Phase 6 detail → [09-mobile-app](09-mobile-app.md).

## Suggested timeline (original estimate)

| Weeks | Focus |
|-------|-------|
| 1–2 | Data model, contracts, Cable ingest/read scaffolding |
| 3–4 | Mercury pipeline + end-to-end ingest |
| 5–6 | Apollo TS port + city/date filtering + JSON-LD |
| 7 | Sitemap automation, Search Console, indexing QA |
| 8 | T440 deployment, tunnel, backups, monitoring |
| 9+ | Community MVP (boards, upload) + DMs |
| 10+ | First non-Chattanooga city pilot |
| 12+ | Mobile Phase 6 (after web MVP gates pass) |

Community phases may overlap weeks 5–9 depending on team capacity. Mobile starts after Phase 5.

## As-built delivery (2026-11-02)

Phases **0–4** are **done** in the monorepo (local dev + LAN E2E on weapon-x). **Phase 5** (tunnel, backups, monitoring, pilot gates) is **next**. weapon-x stack is **unchanged** since Part 8 (**2026-09-04**).

| Phase | Completed | Notes |
|-------|-----------|--------|
| 0–1 | Yes | Cable split, Mercury → Cable ingest, Apollo on Cable API |
| 2–3 | Yes | Boards + DMs before T440 LAN deploy |
| 4 | Yes | JSON-LD, build-time sitemaps |
| LAN Part 8 | Yes (2026-09-04) | Postgres/MinIO Docker, Cable systemd, Mercury Docker; Apollo on Windows |
| 5 | No | Cloudflare Tunnel, warm-sync, clm-host-monitor, off-site backups, AWS Apollo CDN |

The **suggested timeline** table above is the **original week estimate**, not the order work actually landed.

## Phase detail

### Phase 0 — Foundation

- Split Cable into CableDatabase, CableApi, CableMigrate
- Real Postgres schema: City, Venue, Event, ScrapeRun, IngestBatch, Users
- Venue automation fields and state machine
- JWT auth + scope policies
- MinIO provisioned on T440 (or dev) with bucket layout
- OpenAPI published

→ [02-backend-cable-mercury](02-backend-cable-mercury.md)

### Phase 1 — Core platform

- Mercury scheduler/adapters/normalizer/publisher
- Service account JWT for ingest
- Apollo UI port with MUI parity; Cable API replaces TestData
- Mercury poster upload to MinIO; API returns HTTPS image URLs

→ [03-frontend-apollo](03-frontend-apollo.md), [05-media-and-storage](05-media-and-storage.md)

### Phase 2 — Community MVP

- Community schema migration
- Board API (public read, auth write)
- Community tab + event discussion routes
- Image upload via presign flow
- Report button + rate limits

→ [04-community-and-messaging](04-community-and-messaging.md)

### Phase 3 — Messaging

- DM API + inbox/thread UI
- Video upload + playback (1080p H.265 recommended; see media research)
- Unread badge polling
- `Messages` table + `Conversation.type` column (default `direct`) for future group extension

→ [04-community-and-messaging](04-community-and-messaging.md)

### Phase 3b — Media growth (optional)

Trigger when MinIO projection exceeds usable T440 capacity or server-side transcode needed:

- Expand T440 drives / SSD tier, or procure optional NAS
- MinIO + FFmpeg on T440 or NAS Docker (Tier 1b)
- Cloudflare cache rules for `media.*`

→ [open-research/nas-storage-topology.md](open-research/nas-storage-topology.md)

### Phase 4 — Discovery

- Per-route title/meta/canonical
- JSON-LD MusicEvent + Place
- Sitemap index + city/event sitemaps
- Search Console verification and submission

→ [07-seo-and-discovery](07-seo-and-discovery.md)

### Phase 4b — Event live threads (optional, post-MVP)

- Event-scoped live chat or fast-polling board mode
- SignalR evaluation if post rate exceeds polling UX

→ [open-research/group-chat-design.md](open-research/group-chat-design.md)

### Phase 4c — Private group DMs (optional, post-MVP)

- Group create/invite; 3–20 members
- Faster polling or SignalR `JoinConversation`

→ [open-research/group-chat-design.md](open-research/group-chat-design.md)

### Phase 5 — Ops hardening

**Prerequisite (LAN test done 2026-09-04; snapshot 2026-11-02):** T440 **weapon-x** runs Postgres, MinIO, Cable (`clm-cable-api.service`), and Mercury (Playwright Docker). Apollo on Windows validates E2E over LAN. **Next for Phase 5:** Cloudflare Tunnel, encrypted backups, monitoring. → [LAN test plan](../lan_backend_test_env_b116c45a.plan.md) · [Hosting and Hardware Docs](../Hosting%20and%20Hardware%20Docs/README.md)

- Cloudflare Tunnel + TLS
- Daily encrypted backups (Postgres + MinIO)
- Monthly restore drill
- Monitoring and alerts
- Chattanooga quality gates

→ [06-hosting-and-operations](06-hosting-and-operations.md)

### Phase 6 — Mobile (iOS + Android)

- **6a Discovery** — home, venues, venue detail, auth on TestFlight + internal Android track
- **6b Community** — boards, native image upload, report flow
- **6c Messaging** — DMs, push notifications (FCM + APNs)
- **6d Store release** — App Store + Play Store with privacy/TOS

Requires stable Cable read API + auth (Phases 0–1), web community API (Phases 2–3), and pilot validation (Phase 5).

→ [09-mobile-app](09-mobile-app.md)

## MVP exit criteria (full platform)

- Mercury scrapes Chattanooga venues → Cable ingest stable
- Cable serves deduplicated events; Apollo renders from API only
- Role/scope auth working for ingest, admin, ops, community write
- Venue/event boards public read + auth post with image upload
- DMs functional at `/messages`
- Event pages emit valid `MusicEvent` JSON-LD; sitemaps submitted
- Event/venue imagery via stable MinIO URLs (HTTPS in public prod; LAN HTTP on weapon-x today)
- T440 backend reachable from Apollo (**LAN E2E done**; AWS CDN deploy is Phase 5)
- Backups restored successfully in drill
- Pilot quality gates passed (dedup, parse success, freshness, failure rates)

## Venue automation reference

Full state machine, transition rules, and failure policy → [02-backend-cable-mercury](02-backend-cable-mercury.md#venue-automation-state-machine).

## Post-MVP upgrades

| Upgrade | Trigger |
|---------|---------|
| Native mobile apps | Phase 6 after web MVP — see [09-mobile-app](09-mobile-app.md) |
| SignalR realtime | Event-night usage warrants live feel |
| NAS media tier (Phase 3b) | MinIO >70% T440 data volume or server-side transcode needed |
| Remove board noindex | Moderation quality gates met |
| City-prefixed routes | Second city onboarded |
| Full self-host Apollo | AWS cost/simplicity tradeoff decided |
| FFmpeg video thumbnails | T440 or NAS Quick Sync worker |
| Postgres partitioning | Messages >5M rows — see [chat-storage-nosql.md](open-research/chat-storage-nosql.md) |
| Group chat (4b/4c) | After Phase 3 DMs stable |
| 4K HLS / cloud transcode | Concurrent 4K viewers or true 4K retention required |

## Open research

- [Media compression and 4K](open-research/media-compression-and-4k.md)
- [NAS storage topology](open-research/nas-storage-topology.md)
- [Chat storage (NoSQL)](open-research/chat-storage-nosql.md)
- [Group chat design](open-research/group-chat-design.md)
- [Realtime updates](open-research/realtime-updates.md)
- [Full self-host migration](open-research/full-self-host-migration.md)
- [City routing evolution](open-research/city-routing-evolution.md)
- [Mobile stack choice](open-research/mobile-stack-choice.md)
- [Push notifications](open-research/push-notifications.md)
