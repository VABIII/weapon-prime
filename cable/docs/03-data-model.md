# Data model

PostgreSQL schemas **`Venue`** and **`Event`** hold reference and transactional data. EF Core maps to entities in `CableDatabase/Models/`.

## Entity-relationship overview

```mermaid
erDiagram
  VenueCityCodes ||--o{ Venues : has
  Venues ||--o| VenueAddress : has
  Venues ||--o{ Events : hosts
  VenueCityCodes {
    int VenueCityCodeId PK
    string VenueCityCode
    string VenueCityName
    bool IsActive
  }
  Venues {
    int VenueId PK
    uuid VenueGuid
    string VenueName
    int VenueCityCodeId FK
  }
  VenueAddress {
    int VenueAddressId PK
    int VenueId FK
    string Street
    string City
    string State
  }
  Events {
    int EventId PK
    int VenueId FK
    string EventArtist
    date EventDate
    time EventTime
    string EventLink
  }
```

## `Venue.VenueCityCodes`

| Column | Purpose |
|--------|---------|
| `VenueCityCodeId` | PK; aligns with enum in application code (`UKWN`, `CHAT`, `HSVL`, `BHAM`). |
| `VenueCityCode` | Short code (e.g. `CHAT`) for APIs and filters. |
| `VenueCityName` | Display name. |
| `IsActive` | Soft flag for rollout. |

## `Venue.Venues`

| Column | Purpose |
|--------|---------|
| `VenueId` | Surrogate PK; **do not hard-code** in Mercury across environments. |
| `VenueGuid` | **Stable cross-repo identifier** for ingest. Mercury and docs reference this. Fixed values are applied in migration `SetVenueGuidsAndEventDedupIndex` (see `CableDatabase/Migrations` for exact GUIDs). |
| `VenueName` | Canonical display name. |
| `VenueCityCodeId` | FK to city. |
| `VenueAddressId` | Optional FK to `VenueAddress`. |
| `VenueImgSrc`, `VenueImgAlt`, `VenuePhone` | Presentation and contact metadata. |

## `Venue.VenueAddress`

One row per venue location (street, city, state, zip, directions URL).

## `Event.Events`

| Column | Purpose |
|--------|---------|
| `EventId` | Surrogate PK. |
| `VenueId` | Required FK to `Venues`. |
| `EventArtist` | Headliner / show title text from source. |
| `EventDate`, `EventTime` | `date` and `time` in PostgreSQL (`DateOnly` / `TimeOnly` in C#). |
| `EventLink` | Ticket or detail URL; primary part of **deduplication** when present. |
| `EventImgSrc` | Optional image URL. |
| `CreateDate` | Audit. |

## Deduplication (logical)

Cable treats an incoming row as the **same** show when:

1. **`EventLink` is non-empty**: match on `(VenueId, normalized EventLink)`.
2. **Otherwise**: match on `(VenueId, EventDate, trimmed EventArtist)`.

Updates refresh artist, time, image, and link fields. A **partial unique index** enforces non-null links uniqueness per venue (see migrations).

## Seed data

Initial migration seeds Chattanooga-area venues and addresses. Venue identity order is defined in `InsertVenueSeedData`; **ingest clients must use `VenueGuid`**, not assumed `VenueId`, so seeds can evolve safely.
