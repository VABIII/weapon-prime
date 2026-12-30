# Realtime Updates

**Status:** Leaning (Option B — polling)

**Blocks:** Phase 2–3 community ([04-community-and-messaging](../04-community-and-messaging.md))

## Options

| Option | Mechanism | Host impact | UX |
|--------|-----------|-------------|-----|
| **A — SignalR** | WebSocket hub `/hubs/community` | Moderate; persistent connections | Instant; typing/presence possible |
| **B — Polling/SSE** | React Query refetch 3–10s or SSE stream | Low; standard HTTP | Near-live (3–10s delay) |
| **C — Async threads** | REST CRUD only; manual refresh | Minimal | Archive/gallery feel; weak live chat |

## Recommendation (draft)

Ship **Option B (polling)** for MVP. Data model supports upgrading to A without migration. Add SignalR in post-MVP if event-night usage warrants it.

## Next steps

1. Implement `?since=` cursor on board/DM list endpoints
2. Configure TanStack Query `refetchInterval` when tab focused
3. If choosing A later: verify Cloudflare Tunnel WebSocket support early
4. Document `@microsoft/signalr` dependency only when A is decided

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| — | Pending | Social plan recommends B; not formally signed off |
