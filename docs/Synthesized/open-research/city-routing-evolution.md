# City Routing Evolution

**Status:** Open

**Blocks:** Multi-city rollout ([03-frontend-apollo](../03-frontend-apollo.md), [08-delivery-roadmap](../08-delivery-roadmap.md))

## Context

Unified plan targets city-scoped routes (`/{citySlug}/venues/...`). Routing research recommends **flat URLs first** (`/venues/{slug}`) for Chattanooga MVP, deferring city prefix until a second city launches.

## Options

| Option | URL shape | When |
|--------|-----------|------|
| **A — Flat (MVP)** | `/venues/walker`, `/venues/walker/community` | Single city (Chattanooga) |
| **B — City prefix** | `/chattanooga/venues/walker` | Multi-city |
| **C — Hybrid redirect** | Flat URLs redirect to prefixed canonical | Transition period |

## Recommendation (draft)

**Option A** for MVP. Introduce **Option B** when onboarding city #2; add redirects from legacy flat URLs if slugs are globally unique.

## Next steps

1. Confirm venue slugs are unique per city or globally in Cable schema
2. Plan redirect map for legacy slugs (`signal`, `walker`, etc.)
3. Update route registry and sitemap generator when prefix is added
4. Decide default city behavior for `/` when multi-city (geo? last visited? city picker?)

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| — | Pending | Routing doc Option C deferred; flat URLs for Phase 1 |
