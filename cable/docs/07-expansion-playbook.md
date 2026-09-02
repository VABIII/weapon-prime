# Expansion playbook (new city or venue)

Use this when adding **Huntsville (HSVL)**, **Birmingham (BHAM)**, or future metros.

## Preconditions

- `Venue.VenueCityCodes` already contains a row for the city (`HSVL`, `BHAM`, etc.). If adding a **new** city code, ship an EF migration that inserts into `Venue.VenueCityCodes` (and update the C# enum if the app uses it for strongly typed IDs).

## Add venues in Cable

1. Insert `Venue.Venues` rows with:
   - `VenueName`, `VenueCityCodeId`, phone/images as needed.
   - **`VenueGuid`**: assign a new fixed UUID (v4-form, hex only; use `gen_random_uuid()` once, then **hard-code** that value in a migration so Mercury and docs stay reproducible).
2. Insert `Venue.VenueAddress` rows and link `Venues.VenueAddressId`.
3. Optionally add a **partial unique index** remains global on `(VenueId, EventLink)`; no change per city.

## API verification

- `GET /api/venues?cityCode=HSVL` (or `BHAM`) returns new venues with `venueGuid`.
- `POST /api/ingest/events` with those GUIDs creates rows visible under `GET /api/events?cityCode=HSVL`.

## Mercury checklist

| Step | Action |
|------|--------|
| 1 | Add `VENUE_CONFIGS` entry and scraper class under `venue-scrapers/`. |
| 2 | Map scraper key → **`VenueGuid`** in shared constants (mirror [05-mercury-integration.md](./05-mercury-integration.md)). |
| 3 | Add npm script / orchestrator branch if needed. |
| 4 | Normalize dates to `yyyy-MM-dd` before ingest. |
| 5 | Run scrape → ingest against staging Cable; verify dedup with repeated runs. |

## Huntsville / Birmingham POC

- **Data**: No additional city-code migration required; `HSVL` and `BHAM` exist but may have **no venues** until you seed them.
- **Work**: For each real venue site, repeat “Add venues in Cable” + Mercury scraper.
- **Docs**: Append new rows to the mapping table in [05-mercury-integration.md](./05-mercury-integration.md) when GUIDs are assigned.

## Rollback

- Remove Mercury config and stop scheduling scrapes.
- Delete or deactivate venue rows (soft-delete pattern not yet in schema—today use manual SQL or a future `IsActive` on venues if added).
