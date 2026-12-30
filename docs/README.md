# Chatt Live Music — Platform Documentation

Documentation for the **weapon-prime** monorepo ([`VABIII/weapon-prime`](https://github.com/VABIII/weapon-prime)): the multi-city event platform (Cable API, Mercury ingestion, Apollo frontend, community features, and self-hosted infrastructure). All docs live under [`docs/`](README.md) in this repository.

## Repository

| Item | Value |
|------|-------|
| **Remote** | `git@github.com:VABIII/weapon-prime.git` |
| **Default branch** | `dev` (`origin/HEAD` → `dev`) |
| **Other branches** | `main`, `staging` |
| **Layout** | Single monorepo — no git submodules (no `.gitmodules`) |

Top-level directories in git:

| Path | Role |
|------|------|
| `cable/` | CableApi, CableDatabase, CableMigrate (.NET 9) |
| `apollo-redux/` | Current React/TypeScript frontend |
| `mercury_redux/` | TypeScript scraper + Cable ingest |
| `apollo/` | Legacy React frontend (reference / static assets) |
| `mercury/` | Legacy Mercury scraper (reference) |
| `hosting/` | T440 prod compose, warm-sync, clm-host-monitor |
| `docs/` | Platform documentation (this folder) |

Clone and checkout:

```bash
git clone git@github.com:VABIII/weapon-prime.git && cd weapon-prime && git checkout dev
```

## Current status (2026-11-02)

Authoritative ops snapshot. **weapon-x unchanged** since Part 8 LAN test completed **2026-09-04** (~207 events ingested).

| Area | State |
|------|-------|
| **Application (Phases 0–4)** | Done locally — Cable, Mercury, Apollo, community, DMs, SEO |
| **Phase 5 ops** | Next — Cloudflare Tunnel, backups, monitoring (LAN stack live on weapon-x) · [Runbook 11](Runbooks/11-cisco-switch-and-cloudflare-public-edge.md) |
| **Prod server (weapon-x)** | **Part 8 LAN test done (2026-09-04)** — Postgres + MinIO (Docker), Cable (`clm-cable-api.service`), Mercury (Playwright Docker); Apollo on Windows |

→ Full detail: [Runbooks/00-replication-index.md](Runbooks/00-replication-index.md) · [Hosting and Hardware Docs/README.md](Hosting%20and%20Hardware%20Docs/README.md) · [LAN test plan](lan_backend_test_env_b116c45a.plan.md)

## Reading order

| Audience | Start here | Then |
|----------|------------|------|
| **New to the project** | [01-platform-overview](Synthesized/01-platform-overview.md) | [08-delivery-roadmap](Synthesized/08-delivery-roadmap.md) |
| **Backend / Cable** | [02-backend-cable-mercury](Synthesized/02-backend-cable-mercury.md) | [05-media-and-storage](Synthesized/05-media-and-storage.md) |
| **Frontend / Apollo** | [03-frontend-apollo](Synthesized/03-frontend-apollo.md) | [04-community-and-messaging](Synthesized/04-community-and-messaging.md) |
| **DevOps / hosting** | [06-hosting-and-operations](Synthesized/06-hosting-and-operations.md) | [Hosting and Hardware Docs](Hosting%20and%20Hardware%20Docs/README.md) · [LAN test plan](lan_backend_test_env_b116c45a.plan.md) |
| **SEO / growth** | [07-seo-and-discovery](Synthesized/07-seo-and-discovery.md) | — |
| **Mobile (iOS/Android)** | [09-mobile-app](Synthesized/09-mobile-app.md) | [08-delivery-roadmap](Synthesized/08-delivery-roadmap.md) (Phase 6) |

## Document map

| Doc | Topic |
|-----|-------|
| [01-platform-overview](Synthesized/01-platform-overview.md) | Vision, components, architecture, MVP scope |
| [02-backend-cable-mercury](Synthesized/02-backend-cable-mercury.md) | Cable split, schema, auth, API, Mercury pipeline, venue automation |
| [03-frontend-apollo](Synthesized/03-frontend-apollo.md) | UI port, routing, auth UX, data fetching |
| [04-community-and-messaging](Synthesized/04-community-and-messaging.md) | Message boards, DMs, user media upload |
| [05-media-and-storage](Synthesized/05-media-and-storage.md) | MinIO, poster + user media pipelines |
| [06-hosting-and-operations](Synthesized/06-hosting-and-operations.md) | Hybrid T440/AWS hosting, Cisco LAN, ops, full self-host path |
| [Hosting and Hardware Docs](Hosting%20and%20Hardware%20Docs/README.md) | T440 PERC layout, Ubuntu bring-up, mirror sync, health monitor |
| [LAN backend test plan](lan_backend_test_env_b116c45a.plan.md) | weapon-x LAN deploy — Cable, Mercury Docker, Apollo on Windows |
| [11 — Cisco switch & Cloudflare](Runbooks/11-cisco-switch-and-cloudflare-public-edge.md) | Phase 5: public `api` / `media` tunnel + optional Cisco LAN |
| [CLM admin server](Hosting%20and%20Hardware%20Docs/06-clm-admin-server.md) | Day-to-day start/stop, URLs, server identity |
| [07-seo-and-discovery](Synthesized/07-seo-and-discovery.md) | JSON-LD, sitemaps, Search Console |
| [08-delivery-roadmap](Synthesized/08-delivery-roadmap.md) | Phased rollout, MVP gates, timeline |
| [09-mobile-app](Synthesized/09-mobile-app.md) | iOS + Android native apps (Phase 6+) |

## Open research

Unresolved decisions live in [Synthesized/open-research/](Synthesized/open-research/README.md). Main docs link there instead of duplicating option analysis.

## Legacy sources

Older planning docs in [Research Docs/](Research Docs/_ARCHIVED.md) are superseded by this set. They remain for history only.

## Document template

Each synthesized doc follows:

1. **Purpose** — why this doc exists
2. **Decisions locked in** — non-negotiable choices
3. **Architecture / design** — diagrams and tables
4. **Implementation essentials** — endpoints, files, patterns
5. **Dependencies** — links to related docs
6. **Open research** — links to stubs for undecided topics
