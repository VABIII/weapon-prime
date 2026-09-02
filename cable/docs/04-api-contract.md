# API contract

Base URL: configurable (e.g. `http://localhost:5265` from `launchSettings.json`). All JSON uses camelCase in HTTP payloads (ASP.NET Core default).

## Authentication

| Endpoint class | Auth |
|----------------|------|
| Public read (`GET /api/cities`, `GET /api/venues`, `GET /api/events`, `GET /api/health`) | None |
| Ingest (`POST /api/ingest/events`) | Header **`X-Cable-Ingest-Key`** must match `Cable:IngestApiKey` unless running in **Development** with an empty key (see [02-platform-architecture.md](./02-platform-architecture.md)). |

Unauthorized ingest returns **401** with a small JSON error body.

## Health

### `GET /api/health`

Returns **200** when the API process is running.

```json
{ "status": "ok" }
```

## Cities

### `GET /api/cities`

Returns active city codes for filters and UIs.

**Response 200**

```json
[
  {
    "cityCodeId": 2,
    "cityCode": "CHAT",
    "cityName": "Chattanooga",
    "isActive": true
  }
]
```

## Venues

### `GET /api/venues?cityCode=CHAT`

- **Query** `cityCode` (optional): filter by `VenueCityCodes.VenueCityCode` (e.g. `CHAT`, `HSVL`, `BHAM`). Omit to return all venues.

**Response 200**

```json
[
  {
    "venueGuid": "11111111-1111-4111-8111-111111110001",
    "venueName": "The Signal",
    "cityCode": "CHAT",
    "phone": "(423) 498-4700",
    "imageSrc": "/signal_bg_img.gif",
    "imageAlt": "Visit The Signal"
  }
]
```

## Events (read)

### `GET /api/events`

| Query | Required | Description |
|-------|----------|-------------|
| `cityCode` | No | Filter events to venues in this city code. |
| `from` | No | Inclusive start `yyyy-MM-dd`. |
| `to` | No | Inclusive end `yyyy-MM-dd`. |

**Response 200**: array of events with venue metadata.

```json
[
  {
    "eventId": 1,
    "venueGuid": "11111111-1111-4111-8111-111111110001",
    "venueName": "The Signal",
    "cityCode": "CHAT",
    "eventArtist": "Example Artist",
    "eventDate": "2026-05-01",
    "eventTime": "20:00:00",
    "eventLink": "https://example.com/tickets",
    "eventImgSrc": "https://example.com/poster.jpg"
  }
]
```

`eventTime` may be `null` if not provided in the database.

## Ingest (Mercury)

### `POST /api/ingest/events`

**Headers**: `Content-Type: application/json`, `X-Cable-Ingest-Key: <secret>`

**Body**

```json
{
  "events": [
    {
      "venueGuid": "11111111-1111-4111-8111-111111110001",
      "eventArtist": "Artist Name",
      "eventDate": "2026-05-01",
      "eventTime": "20:00",
      "eventLink": "https://venue.com/show/123",
      "eventImgSrc": "https://cdn.example/poster.jpg"
    }
  ]
}
```

| Field | Required | Format |
|-------|----------|--------|
| `venueGuid` | Yes | GUID string; must exist in `Venue.Venues`. |
| `eventArtist` | Recommended | Free text. |
| `eventDate` | Recommended | ISO **date** `yyyy-MM-dd`. |
| `eventTime` | No | `HH:mm` or `HH:mm:ss` (24-hour). |
| `eventLink` | No | URL; when set, used as dedup key with venue. |
| `eventImgSrc` | No | URL |

**Response 200**

```json
{
  "created": 10,
  "updated": 3,
  "skipped": 0,
  "errors": [
    { "index": 5, "message": "Venue not found for venueGuid" }
  ]
}
```

- **Created**: new `Events` rows.
- **Updated**: existing rows matched by dedup rules (see [03-data-model.md](./03-data-model.md)).
- **Skipped**: reserved for future soft rules; currently unused.
- **Errors**: per-row validation failures; other rows may still succeed.

**Dedup rules** (server-side)

1. If `eventLink` is non-whitespace: find row with same `VenueId` and same trimmed `EventLink` → **update**.
2. Else: find row with same `VenueId`, same `EventDate`, same trimmed `EventArtist` → **update**.
3. Else → **insert**.

Invalid `venueGuid` or unparseable date/time yields an **error** entry; invalid optional fields may be stored as null where appropriate.

## Errors

| Status | Meaning |
|--------|---------|
| 400 | Malformed JSON or empty batch where applicable. |
| 401 | Missing/invalid ingest key. |
| 500 | Unhandled server error. |

## OpenAPI

In **Development**, Swagger UI is enabled at `/swagger`. The live OpenAPI document reflects these endpoints once implemented in `CableApi`.
