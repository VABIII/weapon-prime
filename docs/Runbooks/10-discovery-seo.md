# 10 — Discovery and SEO (Phase 4)

## Purpose

Google discovery for Chattanooga live music: per-route metadata, JSON-LD, sitemaps, and Search Console handoff.

## Apollo SEO features

| Feature | Location |
|---------|----------|
| Per-route `<title>`, description, canonical, Open Graph | `PageSeo` + `react-helmet-async` |
| `MusicEvent` JSON-LD | Event detail + venue shows pages |
| `MusicVenue` JSON-LD | Venue shows pages |
| `WebSite` JSON-LD | Home |
| `noindex` | Login, messages, community boards |
| Sitemaps | `public/sitemap*.xml` via `npm run generate-sitemaps` |
| `robots.txt` | Generated alongside sitemaps |

## Environment

```text
VITE_SITE_URL=https://chattanoogalivemusic.org
VITE_CABLE_BASE_URL=https://api.chattanoogalivemusic.org
```

Dev defaults in `apollo-redux/.env.development`:

```text
VITE_SITE_URL=http://localhost:5173
VITE_CABLE_BASE_URL=http://localhost:5265
```

## Discovery routes

| Path | Indexed | JSON-LD |
|------|---------|---------|
| `/` | yes | WebSite |
| `/about` | yes | — |
| `/venues` | yes | — |
| `/venues/:slug` | yes | MusicVenue + MusicEvent[] |
| `/venues/:slug/events/:eventId` | yes | MusicEvent |
| `/venues/:slug/community` | noindex | — |
| `/venues/:slug/events/:id/community` | noindex | — |
| `/login`, `/messages` | noindex | — |

## Generate sitemaps

Requires Cable API running (for active event URLs):

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/apollo-redux" && npm run generate-sitemaps
```

Production build runs this automatically:

```bash
npm run build
```

Outputs in `public/`:

- `sitemap.xml` — index
- `sitemap-static.xml` — home, about, venues list
- `sitemap-venues.xml` — venue pages
- `sitemap-events-chat.xml` — upcoming event detail URLs (city code CHAT)
- `robots.txt`

Past events are excluded from the event sitemap.

## Search Console (manual)

1. Verify domain at [Google Search Console](https://search.google.com/search-console)
2. Submit `https://yourdomain.com/sitemap.xml`
3. After Mercury ingest runs, regenerate sitemaps and redeploy static site
4. Monitor Coverage → Pages for indexing gaps

## Validate structured data

- [Google Rich Results Test](https://search.google.com/test/rich-results) — paste an event URL
- Browser devtools → Elements → search for `application/ld+json`

## Smoke test

```bash
curl -s http://localhost:5173/robots.txt
curl -s http://localhost:5173/sitemap.xml | head
```

With Apollo dev running, open `/venues/signal/events/111` and view page source for `MusicEvent` JSON-LD.
