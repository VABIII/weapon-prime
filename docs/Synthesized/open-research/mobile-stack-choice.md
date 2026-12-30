# Mobile Stack Choice

**Status:** Open

**Blocks:** Phase 6 mobile ([09-mobile-app](../09-mobile-app.md))

## Context

Native apps for iOS and Android start after web MVP (Phase 5). The web client is planned as `apollo_redux` (React 19, TypeScript, MUI). Stack choice determines code sharing, UI approach, and team skills required.

## Options

| Option | Code share with apollo_redux | Native feel | Pros | Cons |
|--------|------------------------------|-------------|------|------|
| **React Native + Expo** | High — TS, TanStack Query, shared OpenAPI client | Strong | Same language as web/Mercury; large ecosystem; OTA updates via Expo | MUI not portable; need RN component library; some native modules |
| **Capacitor** | Highest — same React web bundle in WebView | Weaker | Fastest path if web UI is mobile-responsive; one codebase | Less native UX; WebView perf limits; camera/push via plugins |
| **Flutter** | Low — Dart rewrite | Strong | Excellent cross-platform UI; predictable performance | No reuse of React web code; separate API client generation |
| **.NET MAUI** | Low — C#; shares Cable .NET ecosystem | Moderate | Aligns with Cable/Mercury backend skills | No web UI reuse; smaller mobile community vs RN/Flutter |

## Comparison by priority

| Priority | Strongest fit |
|----------|---------------|
| Maximum reuse of apollo_redux | Capacitor, then React Native + Expo |
| Best native UX / animations | Flutter, then React Native + Expo |
| Align with .NET backend team | .NET MAUI |
| Fastest time to TestFlight | Capacitor (if web is responsive) |

## Recommendation (draft)

Prototype **one screen** (venue list + today's shows) in the top two candidates before deciding:

1. **React Native + Expo** — if willing to rebuild UI in RN components but share TS API layer
2. **Capacitor** — if apollo_redux mobile layout is solid and speed matters most

Defer Flutter/MAUI unless team preference or prototype results rule out JS-based options.

## Next steps

1. Confirm apollo_redux responsive breakpoints meet mobile web quality bar (Capacitor gate)
2. Spike: Expo app calling `GET /cities/{slug}/events` with generated OpenAPI client
3. Spike: Capacitor shell loading apollo_redux build against Cable API
4. Document decision in this stub's Decision log; update [09-mobile-app](../09-mobile-app.md) "Decisions locked in"

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-05-31 | Pending | User requested compare-all; no stack locked |
