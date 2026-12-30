# SEO Rendering Strategy

**Status:** Decided (Option A for MVP)

**Implemented:** Phase 4 — [10-discovery-seo.md](../../Runbooks/10-discovery-seo.md)

## Context

Apollo is a Vite + React SPA. Google renders JavaScript but initial HTML is thin. Stronger SEO may require prerender or SSR.

## Options

| Option | Approach | Effort | Benefit |
|--------|----------|--------|---------|
| **A — Status quo SPA** | Client-side render only; Helmet for meta | Low | Relies on Google JS rendering |
| **B — Prerender** | Vite prerender plugin for key routes | Medium | Real HTML per URL at build time |
| **C — SSR** | Migrate to SSR framework or add SSR layer | High | Best crawlability; largest refactor |

## Decision

Ship **Option A** first: `react-helmet-async` per-route meta, JSON-LD (`MusicEvent`, `MusicVenue`), and build-time sitemaps via `scripts/generate-sitemaps.mjs`.

Add **Option B** prerender only if Search Console shows indexing gaps after 2–4 weeks in production.

## Next steps

1. ~~Deploy MVP with Helmet/route meta + JSON-LD~~ (done)
2. Submit sitemap in Google Search Console after production deploy
3. If event/venue URLs under-indexed, prototype Vite prerender for static route list
4. ~~Document production URL base (`VITE_SITE_URL`) for canonical/sitemap generation~~ (done)

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-07-04 | Option A | SPA + Helmet + JSON-LD + sitemaps; prerender deferred |
