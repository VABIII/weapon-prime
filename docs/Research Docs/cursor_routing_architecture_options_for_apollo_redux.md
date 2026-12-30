> **Superseded** by [03-frontend-apollo](../Synthesized/03-frontend-apollo.md). Kept for history.

# Routing architecture options for web application
_Exported on 5/24/2026 at 18:54:18 EDT from Cursor (3.4.20)_

---

**User**

Using these design docs and the current version of my web site, can you show me some options of how I can architect and implement my routing in the new refactored versioning focusing on centralized and dynamic routing when possible?

@c:\Users\Trey\.cursor\plans\update_unified_platform_plan_ffaeaa5d.plan.md @c:\Users\Trey\.cursor\plans\social_messaging_platform_c4f50e83.plan.md @C:\Users\tbeng\Desktop\weapon-prime\apollo 

---

**Cursor**

I'll review your design plans and compare routing in the current site with the refactored codebase to propose centralized, dynamic options.


Here is a routing architecture guide based on your design docs and the current legacy app.

## Current State vs Target

**Legacy Apollo** (`apollo/src/routes/App.jsx`) uses a flat, static route table:

```25:36:C:\Users\tbeng\Desktop\weapon-prime\apollo\src\routes\App.jsx
            <Routes>
                <Route index path="/" element={ <Home /> } />
                <Route index path='/about' element={ <About /> } />
                <Route index path="/venues/signal" element={ <Signal /> } />
                <Route index path="/venues/barkinglegs" element={ <BarkingLegs /> } />
                <Route index path="/venues/barrelhouse" element={ <Barrelhouse /> } />
                <Route index path="/venues/soldier" element={ <Soldier /> } />
                <Route index path="/venues/walker" element={ <Walker /> } />
                <Route index path="/venues/tivoli" element={ <Tivoli /> } />
                <Route index path="/venues/caverns" element={ <Caverns /> } />
                <Route path="venues" element={ <Venue /> } />
            </Routes>
```

Each venue is its own file with hardcoded props and a `TestData` filter — seven nearly identical wrappers around `VenueContainer`. There are no nested routes, no auth guards, and no dynamic `:slug` params.

**apollo_redux** is still the default Vite scaffold — no router yet.

**Your plans** call for:

| Route | Access |
|-------|--------|
| `/`, `/about`, `/venues`, `/venues/{slug}` | Public (preserved) |
| `/venues/{slug}/community` | Public read |
| `/venues/{slug}/events/{eventId}/community` | Public read |
| `/messages`, `/messages/{id}` | Auth |
| `/login`, `/register` | Public |

The unified plan also mentions future **city-scoped** routes (`/{citySlug}`), which affects how you structure the route tree now.

---

## Recommended Direction

For apollo_redux, I would use **`createBrowserRouter` with a centralized route config**, nested layouts, and dynamic params. That replaces the seven static venue files, scales cleanly into social routes, and supports auth guards and SEO metadata in one place.

Below are three concrete options, from simplest to most structured.

---

## Option A — Centralized Config + Nested Layouts (Recommended)

One typed route tree, domain layouts, dynamic venue resolution.

### Route tree

```mermaid
flowchart TB
  root[RootLayout]
  root --> home["/"]
  root --> about["/about"]
  root --> venues["/venues"]
  root --> venueLayout["/venues/:slug"]
  root --> auth["/login, /register"]
  root --> messagesLayout["/messages"]

  venueLayout --> shows["index → Shows tab"]
  venueLayout --> venueCommunity["community"]
  venueLayout --> eventCommunity["events/:eventId/community"]

  messagesLayout --> inbox["index → Inbox"]
  messagesLayout --> thread[":conversationId"]
```

### Structure

```
src/
  routing/
    routes.tsx          # single source of truth
    routeMeta.ts        # SEO, auth, noindex flags
    loaders.ts          # venue/event prefetch (optional)
    guards/
      RequireAuth.tsx
      GuestOnly.tsx
  layouts/
    RootLayout.tsx      # ThemeProvider, HeaderBar, FooterBar, Outlet
    VenueLayout.tsx     # venue hero + tab nav [Shows | Community]
    MessagesLayout.tsx  # inbox + thread split on desktop
  pages/
    discovery/...
    community/...
    auth/...
    messages/...
```

### Example config

```tsx
// src/routing/routes.tsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootLayout } from '@/layouts/RootLayout';
import { VenueLayout } from '@/layouts/VenueLayout';
import { RequireAuth } from '@/routing/guards/RequireAuth';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, lazy: () => import('@/pages/discovery/HomePage') },
      { path: 'about', lazy: () => import('@/pages/discovery/AboutPage') },
      { path: 'venues', lazy: () => import('@/pages/discovery/VenueListPage') },

      {
        path: 'venues/:slug',
        element: <VenueLayout />,
        loader: venueLoader,           // GET /api/venues?slug= or by slug lookup
        children: [
          { index: true, lazy: () => import('@/pages/discovery/VenueShowsPage') },
          { path: 'community', lazy: () => import('@/pages/community/VenueBoardPage') },
          {
            path: 'events/:eventId/community',
            lazy: () => import('@/pages/community/EventBoardPage'),
          },
        ],
      },

      { path: 'login', lazy: () => import('@/pages/auth/LoginPage') },
      { path: 'register', lazy: () => import('@/pages/auth/RegisterPage') },

      {
        path: 'messages',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            lazy: () => import('@/pages/messages/InboxPage'),
          },
          {
            path: ':conversationId',
            lazy: () => import('@/pages/messages/ThreadPage'),
          },
        ],
      },

      // Legacy slug compatibility during Cable transition
      { path: 'venues/barkinglegs', element: <Navigate to="/venues/barking-legs" replace /> },
    ],
  },
]);
```

### Why this fits your plans

1. **Dynamic venues** — one `VenueLayout` + loader replaces Signal.jsx, Walker.jsx, etc.
2. **Social is additive** — community routes nest under the same venue layout; the Shows tab stays the default index route.
3. **Auth is declarative** — `RequireAuth` wraps `/messages/*` only; board pages stay public-read with auth enforced in `PostComposer`.
4. **SEO metadata** — attach `handle: { seo, noindex }` per route for a shared `<RouteMeta />` component.
5. **Mobile deep links** — same path shapes as `clm://venues/{slug}/community` from the unified plan.

### VenueLayout tab pattern

```tsx
// VenueLayout reads :slug, renders preserved venue UI + tab nav
const { slug } = useParams();
const venue = useRouteLoaderData('venue'); // or useQuery from loader seed

<NavLink to={`/venues/${slug}`} end>Shows</NavLink>
<NavLink to={`/venues/${slug}/community`}>Community</NavLink>
<Outlet context={{ venue }} />
```

This matches the plan: preserve the existing venue detail view, add Community as a sibling tab route.

---

## Option B — Route Registry Pattern (Metadata-Driven)

Same URLs as Option A, but routes are **data objects** composed from domain modules. Better when discovery, community, auth, and messages grow independently.

### Registry

```tsx
// src/routing/types.ts
export type RouteAccess = 'public' | 'auth' | 'guest';
export type AppRoute = {
  id: string;
  path: string;
  access: RouteAccess;
  lazy: () => Promise<{ default: ComponentType }>;
  seo?: { title: string; jsonLd?: boolean };
  noindex?: boolean;
  nav?: { labelKey: string; header?: boolean };
};

// src/routing/discoveryRoutes.ts
export const discoveryRoutes: AppRoute[] = [
  { id: 'home', path: '/', access: 'public', lazy: () => import('@/pages/discovery/HomePage'), seo: { title: 'Today\'s Shows', jsonLd: true } },
  { id: 'venues', path: '/venues', access: 'public', lazy: () => import('@/pages/discovery/VenueListPage'), nav: { labelKey: 'VenueLink', header: true } },
  // ...
];

// src/routing/buildRouter.ts
export function buildRouter(routes: AppRoute[]) {
  return createBrowserRouter(flattenToReactRouterTree(routes));
}
```

### Benefits

- **HeaderBar nav** can be generated from `routes.filter(r => r.nav?.header)`.
- **SEO sitemap generation** can iterate the same registry.
- **Auth policy** lives on the route object, not scattered across components.
- **Board pages** get `noindex: true` in one place per the social plan.

### Tradeoff

More abstraction upfront. Worth it if you expect city prefixes, moderator routes, or admin surfaces later.

---

## Option C — Deferred City Prefix (Two-Phase URL Strategy)

The unified plan mentions `/{citySlug}` routes; the social plan uses flat `/venues/{slug}`. You can support both without rewriting later.

### Phase 1 (Chattanooga MVP)

Keep flat URLs to preserve legacy behavior:

```
/venues/walker
/venues/walker/community
```

### Phase 2 (multi-city)

Add optional city segment with redirects:

```
/:citySlug/venues/:slug
/:citySlug/venues/:slug/community
```

Implementation:

```tsx
// Phase 1
{ path: 'venues/:slug', ... }

// Phase 2 — add parent, keep redirects
{
  path: ':citySlug',
  children: [
    { path: 'venues/:slug', ...same VenueLayout... },
  ],
}
// Redirect /venues/walker → /chattanooga/venues/walker
```

**Recommendation:** Start with Option A flat paths for MVP. Design `VenueLayout` and loaders to accept `citySlug` as an optional param or query so Phase 2 is additive, not a rewrite.

---

## Cross-Cutting Concerns

### 1. Legacy slug map

Your plans mention mapping legacy slugs (`signal`, `walker`, `barkinglegs`) to Cable `VenueGuid`. Keep a small static map for redirects and i18n namespace keys:

```tsx
// src/config/legacyVenueSlugs.ts
export const LEGACY_VENUE_SLUGS = {
  signal: 'signal',
  walker: 'walker',
  barkinglegs: 'barking-legs',  // normalize if Cable uses kebab-case
  // ...
} as const;
```

Use in the loader: resolve slug → Cable venue ID → cache in TanStack Query.

### 2. Auth guards (two levels)

| Level | Where | Purpose |
|-------|--------|---------|
| Route guard | `/messages/*` | Redirect to `/login?returnTo=...` |
| Action guard | `PostComposer`, DM compose | Show "Sign in to post" on public board pages |

```tsx
function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
}
```

Board routes stay public; only write actions require auth — matching your locked-in decision.

### 3. Loaders vs TanStack Query

| Approach | Best for |
|----------|----------|
| React Router `loader` | Initial venue/event data, 404 on bad slug, SSR later |
| TanStack Query in components | Board polling (Option B realtime), DM unread counts |

A practical split: loader fetches venue shell data; React Query handles community/DM freshness with `refetchInterval`.

### 4. SEO and `noindex`

```tsx
// route handle
{
  path: 'community',
  handle: {
    meta: {
      title: (ctx) => `${ctx.venue.name} Community`,
      noindex: true,  // per social plan until moderation matures
    },
  },
}
```

Discovery routes (`/`, `/venues/:slug`) keep JSON-LD; community routes get `noindex`.

### 5. Error handling

Wire up the existing `ErrorPage` pattern from legacy Apollo:

- `errorElement` on root for unexpected errors
- `loader` returning `throw new Response('Not Found', { status: 404 })` for unknown slugs
- Dedicated `NotFoundPage` for unknown paths

---

## Comparison Matrix

| Criterion | Option A (Nested layouts) | Option B (Registry) | Legacy pattern (avoid) |
|-----------|---------------------------|---------------------|------------------------|
| Centralized | Yes — one `routes.tsx` | Yes — composed modules | No — scattered files |
| Dynamic venues | Yes | Yes | No — 7 static routes |
| Social nesting | Natural tab/outlet model | Same, via tree builder | Hard to add |
| Auth guards | `<RequireAuth />` layout | Metadata-driven wrapper | Manual per page |
| SEO / noindex | Route `handle` | Route object fields | Manual per page |
| Multi-city later | Add parent route + redirects | Extend registry | Full rewrite |
| Complexity | Low–medium | Medium | Low now, high later |
| Mobile parity | Path-for-path match | Same | Would need mapping |

---

## Suggested Implementation Sequence

1. **Foundation** — `createBrowserRouter`, `RootLayout` (theme, HeaderBar, FooterBar, providers), wire `ErrorPage`.
2. **Discovery port** — dynamic `/venues/:slug` with loader + single `VenueShowsPage` (replaces 7 venue files).
3. **Venue tabs** — add `VenueLayout` with `[Shows | Community]`; index route preserves current UX.
4. **Community routes** — nested `community` and `events/:eventId/community`.
5. **Auth** — `/login`, `/register`, `RequireAuth` for `/messages/*`.
6. **Legacy redirects** — `/venues/barkinglegs` → canonical slug if needed.
7. **Later** — optional `/:citySlug` prefix, moderator routes, sitemap from route registry.

---

## What to Avoid

- **Copying the 7 static venue route files** into TypeScript — that duplicates what Cable API + `:slug` should replace.
- **Mixing `BrowserRouter` + `<Routes>` with `createBrowserRouter`** — legacy `main.jsx` imports both but only uses `BrowserRouter`; pick one pattern in apollo_redux.
- **Auth-gating board read routes** — plans say public read; only gate compose/DM/messages.
- **Relative image paths without `BASE_URL`** — your research doc notes nested routes break relative asset paths; keep logos as root-relative `/walker_logo_no_bg_md.png` or API URLs.

---

## My Recommendation

Use **Option A** for apollo_redux MVP, with a thin **route metadata layer** from Option B (`access`, `noindex`, `nav`) even if you don't build a full registry yet. That gives you:

- One dynamic venue route instead of seven files
- Nested community routes aligned with the tab UX in your social plan
- Centralized auth for messages
- A clear path to city prefixes and mobile deep links

If you want, I can next sketch the exact file-by-file scaffold (types, `routes.tsx`, layouts, guards) tailored to your preferred folder structure — still in Ask mode, so as a blueprint only unless you switch to Agent mode for implementation.

