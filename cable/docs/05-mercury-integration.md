# Mercury integration

Mercury (Playwright-based scrapers) is the **ingestion** client for Cable. It must **not** connect to PostgreSQL directly.

## Environment variables

| Variable | Purpose |
|----------|---------|
| `CABLE_BASE_URL` | API origin, e.g. `http://localhost:5265` (no trailing slash). |
| `CABLE_INGEST_URL` | Full URL for ingest POST; default `{CABLE_BASE_URL}/api/ingest/events`. |
| `CABLE_INGEST_API_KEY` | Value for `X-Cable-Ingest-Key`. Required when Cable is not in Development-with-empty-key mode. |

## Health check

Mercury should treat **`GET {CABLE_BASE_URL}/api/health`** as the connectivity probe (replaces legacy Atlas `GET` against a POST-only route).

## Wire format

Send **JSON** bodies matching [04-api-contract.md](./04-api-contract.md) (`events` array). Each scraped row must include **`venueGuid`** for the venue that produced the event.

### Date and time

| Source (Mercury `VenueEvent`) | Cable field |
|-------------------------------|-----------|
| `eventDate` (often US-style or arbitrary string) | Parse/normalize to **`yyyy-MM-dd`** before POST. |
| `eventTime` | Normalize to **`HH:mm`** or **`HH:mm:ss`** (24-hour) when possible; omit or null if unknown. |

Mercury may use a small normalizer (e.g. try ISO first, then US `MM/dd/yyyy`) and skip or log rows that cannot be parsed.

### Stable venue keys

Do **not** match venues by display string alone. Use this mapping from **scraper config key** to **`VenueGuid`** (fixed in Cable migration `SetVenueGuidsAndEventDedupIndex`):

| Mercury `venueName` key | Venue | `venueGuid` |
|-------------------------|-------|-------------|
| `signal` | The Signal | `11111111-1111-4111-8111-111111110001` |
| `barkingLegs` | Barking Legs Theater | `11111111-1111-4111-8111-111111110002` |
| `barrelhouse` | Barrelhouse Ballroom | `11111111-1111-4111-8111-111111110003` |
| *(no scraper yet)* | Soldiers and Sailors Memorial Auditorium | `11111111-1111-4111-8111-111111110004` |
| *(no scraper yet)* | The Walker Theatre | `11111111-1111-4111-8111-111111110005` |
| `tivoli` | The Tivoli Theatre | `11111111-1111-4111-8111-111111110006` |
| `caverns` | The Caverns | `11111111-1111-4111-8111-111111110007` |

Memorial and Walker are seeded in Cable for Apollo parity; add Mercury modules when ticket pages are in scope.

## Batching and retries

- Send batches per venue or combined runs; Cable handles per-row errors in the response.
- Use exponential backoff or fixed delay (e.g. 2s) on **5xx** or network errors, up to 3 attempts.
- Log `created`, `updated`, and `errors` from the ingest response for operations visibility.

## Code layout (Mercury)

- Central client: `cable-service.ts` (or equivalent) calling `POST /api/ingest/events` with the API key header.
- Constants: shared `venueGuidByScraperKey` map aligned with this document.
- Orchestrator: after each venue scrape (or after full run), map `VenueEvent` → ingest DTO with `venueGuid` and normalized dates.

## Deprecated integration

The legacy **Atlas** payload (`EventsList` with `EventVenue` string and non-ISO dates) is **not** compatible with Cable’s model. Remove or bypass `atlas-service` in favor of the Cable ingest client.
