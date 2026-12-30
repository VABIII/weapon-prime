# Full Self-Host Migration

**Status:** Open

**Blocks:** Post-MVP ops ([06-hosting-and-operations](../06-hosting-and-operations.md))

## Context

MVP uses **hybrid hosting**: PowerEdge T440 for Cable + Postgres + MinIO (LAN via Cisco 3560-CX); AWS for Apollo static site. Documented path to hosting everything on owned infrastructure. Raspberry Pi path retired 2026-08-24.

## Options

| Option | Apollo host | CDN | Tradeoff |
|--------|-------------|-----|----------|
| **A — T440 serves static** | Caddy/nginx serves `dist/` on T440 | Optional Cloudflare | Single stack; home bandwidth for all traffic |
| **B — Second lightweight host** | Small VPS or NUC serves static | Cloudflare | Offloads T440; two machines to maintain |
| **C — Stay hybrid** | AWS S3 + CloudFront | AWS | Simplest CDN; vendor dependency |

## Recommendation (draft)

Document **Option A** as target end state; stay on **Option C** for MVP. Revisit when Chattanooga pilot traffic is known.

## Next steps

1. Measure Apollo static asset size and monthly bandwidth at pilot scale
2. Benchmark Caddy static file serving on T440 under expected concurrent users
3. Write migration checklist: DNS cutover, CloudFront decommission, env var changes
4. Estimate video UGC bandwidth impact on home upload cap

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-05-31 | Hybrid for MVP | User selected hybrid with future full self-host path |
| 2026-08-24 | Host = T440 | Replaced Raspberry Pi; Option A now means Apollo on T440 |
