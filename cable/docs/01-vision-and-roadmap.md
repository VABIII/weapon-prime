# Vision and roadmap

## North star

Build a **single source of truth** for live music events across the United States: a **PostgreSQL-backed API (Cable)** that stores canonical venue and event data, fed by **ingestion bots (Mercury)** and consumed by **clients such as Apollo** and future partners.

Mercury collects and normalizes public listings; Cable validates, deduplicates, and persists. Neither scrapers nor frontends own the database schema or long-term truth.

## Phased rollout

| Phase | Geography | Goal |
|-------|-----------|------|
| 1 | Chattanooga, TN | End-to-end ingest from Mercury, public read API, Apollo (or equivalent) reads only from Cable. |
| 2 | Huntsville (HSVL) and Birmingham (BHAM), AL | Prove **multi-metro** operations: same API contract, new `Venues` rows and city codes, new Mercury modules—**no architectural fork**. |
| 3 | National expansion | Add cities and venues operationally; scale monitoring, rate limits, and coverage metrics. |

City codes `CHAT`, `HSVL`, and `BHAM` are already modeled in `Venue.VenueCityCodes` (see [03-data-model.md](./03-data-model.md)).

## Non-goals (current phase)

- Mercury writing directly to PostgreSQL (bypassing Cable).
- Apollo (or any UI) mutating canonical event rows without going through Cable’s controlled endpoints.
- Replacing venue websites; ingestion respects site structure and terms of use.

## Success criteria

- A new engineer can stand up Postgres + Cable + run Mercury against **documented** endpoints and keys.
- Adding a venue in Chattanooga is: seed or migrate `Venues`, add Mercury scraper config + `VenueGuid`, deploy.
- Adding a new city follows [07-expansion-playbook.md](./07-expansion-playbook.md).
