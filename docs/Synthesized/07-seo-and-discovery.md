# 07 — SEO and Discovery

## Purpose

Actionable checklist for improving Google visibility of live music event pages — structured data, metadata, sitemaps, Search Console, and content strategy.

## Decisions locked in

- **Own inventory strategy** — maximize inclusion of your event data in Google surfaces; do not ingest Google's event corpus.
- **JSON-LD on discovery pages** — `MusicEvent`, `Place` on event and venue pages.
- **Board pages noindex (MVP)** — avoid thin UGC in search until moderation matures.
- **Realistic expectations** — rank long-tail first ("Chattanooga live music calendar", venue names); head term "live music Chattanooga" is competitive.

## Current gaps (legacy Apollo)

- Single static `<title>` in `index.html` for all routes
- No per-route meta description
- No JSON-LD, sitemap, or Search Console integration
- SPA ships thin initial HTML (crawlers can render JS but prerender/SSR helps)

## Technical checklist

### Per-route metadata

For `/`, `/about`, each venue route, and event detail views:

- Unique `<title>` including city, "live music", and venue/event name where relevant
- Meta description per route
- Canonical URL
- Open Graph tags for event detail pages

Implementation: `react-helmet-async` or route `handle` + shared `<RouteMeta />` component.

### Structured data (JSON-LD)

| Type | Used on | Key fields |
|------|---------|------------|
| `MusicEvent` | Event pages | name, start/end, location, image, performer, offers |
| `Place` | Venue pages | name, address, geo where available |

- Stable event URLs with canonical IDs
- `image` field uses HTTPS URL from Cable API (same as UI)

### Sitemaps

- `sitemap.xml` index at site root
- City-partitioned event sitemaps
- Include `lastmod` when event data changes
- Auto-expire past event URLs from active sitemaps
- `robots.txt` allows important paths; references sitemap index

Route registry can drive sitemap generation → [03-frontend-apollo](03-frontend-apollo.md).

### Search Console

1. Verify domain in [Google Search Console](https://search.google.com/search-console)
2. Submit sitemap index
3. Monitor coverage/indexing reports
4. Resubmit after major event updates
5. Fix crawl errors promptly

### Performance and mobile

- Core Web Vitals baseline (LCP, CLS)
- Fast mobile experience
- No intrusive interstitials

## Content strategy

- City landing pages with crawlable event lists and unique intro copy
- Venue summaries with normalized NAP (name, address, place) where available
- Internal links: city ↔ venue ↔ event
- Avoid duplicate thin pages — consolidate near-identical event entries
- Pages that answer "what's playing tonight / this weekend" align better with local intent

## Off-site levers

- Links from local blogs, venues, tourism sites, social profiles
- Google Business Profile if operating as a public-facing brand (map pack visibility)

## Board and community pages

- Set `<meta name="robots" content="noindex">` on `/venues/{slug}/community` and event community routes initially
- Revisit when moderation quality gates are met

## Dependencies

- Apollo route meta implementation → [03-frontend-apollo](03-frontend-apollo.md)
- Event image URLs in JSON-LD → [05-media-and-storage](05-media-and-storage.md)

## Open research

- [SEO rendering strategy](open-research/seo-rendering-strategy.md) — Vite prerender plugin vs SSR vs status quo SPA
