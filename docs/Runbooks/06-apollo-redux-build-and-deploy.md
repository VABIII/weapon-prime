# 06 — Apollo-redux Build and Deploy

## Purpose

Run the Apollo frontend locally and build for static deploy (AWS Phase 5).

## Prerequisites

- Cable API running on port 5265 (Runbook 04)
- Postgres + MinIO via Docker (Runbook 02, 07)
- Mercury ingest for live event data (Runbook 05)

## Environment

`apollo-redux/.env.development`:

```text
VITE_CABLE_BASE_URL=http://localhost:5265
VITE_SITE_URL=http://localhost:5173
```

Production build (Phase 5 deploy):

```text
VITE_CABLE_BASE_URL=https://api.chattanoogalivemusic.org
VITE_SITE_URL=https://chattanoogalivemusic.org
```

## Local dev

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/apollo-redux" && npm install && npm run dev
```

Open http://localhost:5173

Cable API runs via `dotnet run --project CableApi/CableApi.csproj` (not Docker). See Runbook 04.

## Routes

| Path | Page | Indexed |
|------|------|---------|
| `/` | Today's shows (posters) or upcoming fallback | yes |
| `/about` | About | yes |
| `/venues` | Venue grid | yes |
| `/venues/:slug` | Venue hero + event cards from Cable | yes |
| `/venues/:slug/events/:eventId` | Public event detail (SEO canonical URL) | yes |
| `/venues/:slug/community` | Venue message board | noindex |
| `/venues/:slug/events/:eventId/community` | Event discussion board | noindex |
| `/login` | Sign in | noindex |
| `/messages` | DM inbox (auth required) | noindex |
| `/messages/:conversationId` | DM thread (auth required) | noindex |

Legacy slug aliases resolve via `resolveVenueSlug()` (`barking-legs` → `barkinglegs`, `soldiers` → `soldier`, etc.).

Community and messaging details: Runbooks [08-community-mvp.md](08-community-mvp.md), [09-dm-messaging.md](09-dm-messaging.md).

SEO (JSON-LD, sitemaps): Runbook [10-discovery-seo.md](10-discovery-seo.md).

## Production build

```bash
cd "C:/Users/tbeng/Desktop/weapon-prime/apollo-redux" && npm run build
```

Build runs `generate-sitemaps` automatically (requires Cable API up for event URLs). Output: `dist/` — upload to S3/CloudFront in Phase 5.

Regenerate sitemaps only:

```bash
npm run generate-sitemaps
```

## UI polish (completed)

- i18n namespaces registered (`Home`, `HeaderBar`, `Venues`, `NoShows`, `About`)
- Venue/event images from legacy `apollo/public/` PNG/JPG/GIF assets (see `src/constants/venueMeta.ts`)
- Styled components ported from legacy Apollo (`styledComponents/`, `venueComponents/`)
- Event posters from MinIO with venue-logo fallback (`EventPosterImg`)
- Home: today's shows use poster cards; no-shows state shows upcoming cards with venue logos

## Parity checklist vs legacy Apollo

- [x] MUI theme colors (nightMoon, mandarin)
- [x] Header nav: Shows / Venues / About (+ Messages when signed in)
- [x] Home today vs upcoming cards
- [x] Venue grid with root-relative logo paths (`/walker_logo_no_bg_md.png`, etc.)
- [x] Venue detail hero + event cards with MinIO posters
- [x] About markdown content
- [x] Data from Cable API (not TestData)
- [x] i18n strings render (not raw keys)

## Static assets

Venue logos and hero images live in `apollo-redux/public/`. Source of truth for filenames: `src/constants/venueMeta.ts`.

To refresh from legacy Apollo:

```bash
cp "/c/Users/tbeng/Desktop/weapon-prime/apollo/public/"*.png "/c/Users/tbeng/Desktop/weapon-prime/apollo/public/"*.jpg "/c/Users/tbeng/Desktop/weapon-prime/apollo/public/"*.gif "C:/Users/tbeng/Desktop/weapon-prime/apollo-redux/public/"
```

Optional placeholder fetch script: `npm run fetch-assets` (prefer real assets above).
