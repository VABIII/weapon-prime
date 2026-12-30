# 03 — Frontend (Apollo)

## Purpose

Covers the **apollo-redux** TypeScript app: legacy UI port, routing, auth UX, data fetching, and SEO. **Phases 0–4 complete** (snapshot [08-delivery-roadmap](08-delivery-roadmap.md) · **2026-11-02**).

## Implementation status (2026-11-02)

| Layer | State |
|-------|--------|
| Legacy `apollo/` | Reference for visual parity and static assets |
| **apollo-redux** | Shipped — Vite + React 19 + MUI, Cable API client, discovery + community + DMs + JSON-LD/sitemaps |

**LAN E2E:** Windows dev server (`npm run dev` or [`hosting/scripts/start-apollo-dev.ps1`](../../hosting/scripts/start-apollo-dev.ps1)) → weapon-x Cable API at `192.168.40.186:5265`. Build/deploy runbook → [06-apollo-redux-build-and-deploy.md](../Runbooks/06-apollo-redux-build-and-deploy.md).

## Decisions locked in

- **Visual parity** — port legacy `apollo/` Home, Venues, VenueDetail, About, HeaderBar, FooterBar without redesign.
- **Cable API replaces TestData** — same card layouts, new data source via typed Cable client (`api/cableClient.ts`).
- **Routing Option A** — centralized `createBrowserRouter` + nested layouts (locked default).
- **Board read public, write gated** — `RequireAuth` for `/messages/*`; compose/upload requires login.
- **TanStack Query** default for API cache and board/DM polling.

## Route map

| Route | Access | Notes |
|-------|--------|-------|
| `/` | Public | Home — today's shows |
| `/about` | Public | About page |
| `/venues` | Public | Venue grid |
| `/venues/{slug}` | Public | Shows tab (default) |
| `/venues/{slug}/community` | Public read | Venue board |
| `/venues/{slug}/events/{eventId}/community` | Public read | Event board |
| `/messages` | Auth | DM inbox |
| `/messages/{conversationId}` | Auth | DM thread |
| `/login`, `/register` | Public | Auth pages |

Legacy slugs (`signal`, `walker`, etc.) redirect via lookup table during Cable transition.

## Routing architecture

```mermaid
flowchart TB
  root[RootLayout]
  root --> home["/"]
  root --> about["/about"]
  root --> venues["/venues"]
  root --> venueLayout["/venues/:slug"]
  root --> auth["/login /register"]
  root --> messages["/messages"]

  venueLayout --> shows["index Shows"]
  venueLayout --> venueCommunity["community"]
  venueLayout --> eventCommunity["events/:eventId/community"]

  messages --> inbox["index Inbox"]
  messages --> thread[":conversationId"]
```

### Folder structure (as built)

```
apollo-redux/src/
  routing/routes.tsx       # createBrowserRouter — single source of truth
  guards/RequireAuth.tsx   # wraps /messages routes
  layouts/
    RootLayout.tsx
    VenueLayout.tsx
  pages/                   # HomePage, VenuesPage, VenueShowsPage, community, MessagesPage, …
  components/
    community/             # BoardPanel, CommunityBoardLayout, ReportButton
    messages/              # MessagePanel
  api/cableClient.ts
  hooks/                   # useCableQueries, useBoardQueries, useDmQueries
  seo/                     # jsonLd, PageSeo, generate-sitemaps.mjs (build)
```

DM routes use one **`MessagesPage`** for inbox and thread (`/messages` and `/messages/:conversationId`), each wrapped in **`RequireAuth`** in `routes.tsx`.

### VenueLayout tab pattern

Preserve existing venue hero + event cards. Add tab nav:

```
[ Shows ]  [ Community ]
```

- Shows = current `VenueContainer` view (default index route)
- Community = venue-scoped board (public read)

Event cards get "Discussion (N)" link → event community route.

### Auth guards

| Guard | Scope | Behavior |
|-------|-------|----------|
| Route | `/messages/*` | Redirect to `/login?returnTo=...` |
| Action | Board compose, DM compose | "Sign in to post" for anonymous users on public board pages |

## UI parity reference (Phase 1 — done)

| Legacy route | Preserved in apollo-redux |
|--------------|---------------------------|
| `/` | CLM logo, Today shows, NoShows, venue logo cards |
| `/venues` | Venue grid with logo cards |
| `/venues/{slug}` | Venue hero, address, phone, event cards |
| `/about` | About content |
| Global | HeaderBar (Shows/Venues/About), FooterBar, MUI theme (`nightMoon`, `mandarin`) |

Stack in use: MUI, react-router-dom, react-i18next, TanStack Query, `react-helmet-async`, Cable client (not legacy TestData).

## HeaderBar (shipped)

- Sign In / Avatar menu; Messages icon with unread badge → `/messages`

## Data fetching

| Pattern | Use |
|---------|-----|
| TanStack Query | Event/venue lists, board polling, DM unread counts |
| Route loaders | Optional venue prefetch by slug |
| OpenAPI / Cable client | Typed requests via `api/cableClient.ts` |

Board polling interval: 3–10s while tab focused (MVP default). See [open-research/realtime-updates.md](open-research/realtime-updates.md).

## Mobile parity

Web route shapes are **canonical** for iOS/Android deep links, universal links, and app links. Mobile screens map 1:1 to the route table above → [09-mobile-app](09-mobile-app.md). Keep path segments stable when adding city prefixes later.

## SEO integration

- **`PageSeo`** + `seo/jsonLd.ts` on discovery routes; board pages `noindex` where configured
- Discovery pages: unique title, meta description, canonical, JSON-LD
- Board pages: `noindex: true` initially
- Full SEO checklist → [07-seo-and-discovery](07-seo-and-discovery.md)

## Dependencies

- Community UI components → [04-community-and-messaging](04-community-and-messaging.md)
- Image URLs → [05-media-and-storage](05-media-and-storage.md)
- Auth endpoints → [02-backend-cable-mercury](02-backend-cable-mercury.md)
- Mobile clients → [09-mobile-app](09-mobile-app.md)

## Open research

- [City routing evolution](open-research/city-routing-evolution.md) — `/{citySlug}` prefix timing
- [SEO rendering strategy](open-research/seo-rendering-strategy.md) — prerender vs SSR for SPA
