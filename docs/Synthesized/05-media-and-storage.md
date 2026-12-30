# 05 — Media and Storage

## Purpose

Defines how event posters, venue branding, and user-uploaded board media are stored, served, and backed up using self-hosted MinIO on the PowerEdge T440.

## Decisions locked in

- **MinIO on T440** as default S3-compatible store (Garage, SeaweedFS valid alternatives).
- **No S3 SDK in Apollo browser** — clients use HTTPS URLs from Cable API or direct MinIO GET.
- **Direct browser GET** for media — not proxied through Cable API (keeps API lean).
- **RAID / dedicated data volume** for Postgres + MinIO on T440; prefer SSD for DB and hot media when available.
- **Two media classes** — system ingest posters vs user-generated board content (separate prefixes).
- **Tiered media processing** — three tiers with distinct compression targets; MVP remains 1080p-friendly for video. See [open-research/media-compression-and-4k.md](open-research/media-compression-and-4k.md).

## Media tiers

| Tier | Key pattern | Processing | Serve |
|------|-------------|------------|-------|
| **System posters** | `{citySlug}/{eventId}/{contentHash}.webp` | Resize to max 1200px WebP on Mercury ingest | Event cards, OG images |
| **User images** | `user-media/{userId}/{uuid}/display.webp` (+ optional `original.*`, `thumb.webp`) | Client or NAS worker renditions | `srcset` in board gallery |
| **User video** | `user-media/{userId}/{uuid}/video.mp4` (+ `poster.webp`) | MVP: client 1080p H.265 or original with caps; post-MVP: NAS/cloud transcode | Inline `<video>` |

Full sizing calculator, compression matrix, and pipeline options → [open-research/media-compression-and-4k.md](open-research/media-compression-and-4k.md).

## Media classes (legacy table)

| Class | Writer | Key pattern | Reader |
|-------|--------|-------------|--------|
| Event/venue posters | Mercury ingest | `{citySlug}/{eventId}/{contentHash}.webp` | Apollo via API `imageUrl` |
| User board media | Authenticated user | `user-media/{userId}/{uuid}/…` (see tiers above) | Apollo via MinIO HTTPS |

### DB storage strategy

Choose one consistent approach:

- Store **`imageUrl`** (absolute HTTPS) on `Event` / venue branding fields, **or**
- Store **`imageObjectKey`** + server-configured public base URL resolved at serialize time

For **private buckets**, read API returns time-limited presigned GET URLs; document expiry for Apollo caching.

## Upload flows

### Mercury poster pipeline

1. Download source image from upstream (Ticketmaster, Squarespace, venue CDN).
2. Resize to max 1200px wide; convert to WebP.
3. Upload to MinIO with deterministic key.
4. Include resulting URL or object key in Cable ingest payload.

### User media pipeline

1. Client calls `POST /api/media/presign` (auth required) → receives presigned PUT URL + `mediaId`.
2. Client uploads directly to MinIO (large files bypass API).
3. Client submits board post with `mediaIds[]`; Cable validates ownership + MIME whitelist.

**MIME whitelist:** `image/jpeg`, `image/webp`, `image/png`, `video/mp4`, `video/webm`

**Size limits (MVP):** 15 MB image upload (10 MB if renditions not yet implemented); 100 MB video; 60 s duration cap

**Tiered limits (recommended):** posters ≤2 MB stored; board images serve display WebP ≤2 MB; video store 1080p H.265 ≤100 MB. 4K source retention requires NAS or cloud path → [open-research/nas-storage-topology.md](open-research/nas-storage-topology.md).

**Video:** MVP serves single MP4 (prefer client-side 1080p H.265); FFmpeg poster frame on NAS post-MVP. See open research.

## Apollo image rules

| Asset type | Rule |
|------------|------|
| Event/venue posters | `<img src={apiImageUrl} />` only; handle `onError` + placeholder |
| Static logos/favicon | Root-relative paths: `/walker_logo_no_bg_md.png` — **not** relative `./` paths |
| Subpath deploy | Prefix with `import.meta.env.BASE_URL` |

**Why root-relative:** Legacy Apollo used relative `src` values that break on nested routes (e.g. `/venues/signal` resolves `./logo.png` to `/venues/logo.png`). Files must exist in `public/` with matching names.

**Legacy state:** Until Cable/Mercury emit MinIO URLs, test fixtures may use third-party `eventImgSrc` hotlinks — that is a data-pipeline fix, not frontend-only.

## T440 topology

See full hosting context in [06-hosting-and-operations](06-hosting-and-operations.md). Media-specific layout:

```mermaid
flowchart LR
  subgraph serverStack [T440DockerCompose]
    api[CableApi]
    pg[(PostgreSQL)]
    minio[MinIO]
  end
  mercury[MercuryTS] -->|PUT_posters| minio
  mercury -->|ingest_metadata| api
  apollo[ApolloTS] -->|GET_media| minio
  api -->|presigned_PUT| minio
  api --> pg
```

- MinIO on internal Docker network; expose HTTPS via reverse proxy (Caddy/nginx) on `media.example.com`.
- Do not expose MinIO admin console broadly without hardening.

## Access modes

| Mode | When | Apollo impact |
|------|------|---------------|
| Public-read bucket | Non-sensitive posters, public board media | Stable public URLs in JSON |
| Private + presigned GET | Limit hotlinking, time-bound access | API returns expiring URLs |
| Cloudflare in front | Edge cache, abuse shaping | Same URL shape |

Capture chosen mode in ops runbooks. Apollo always consumes URLs from API JSON (including JSON-LD `image` / `og:image`).

## Operations

| Concern | Approach |
|---------|----------|
| Disk | T440 data volume (prefer SSD for DB/hot media); **expand bays or NAS** when MinIO >70% disk or RAID redesign needed → [open-research/nas-storage-topology.md](open-research/nas-storage-topology.md) |
| Backups | Encrypted Postgres + MinIO bucket/volume sync; test restore |
| Security | Strong MinIO credentials, firewall, regular image updates |
| Abuse | Rate limits on presign; size/MIME validation |
| Bandwidth | Home upload is bottleneck for video; cap duration (30–60s MVP) |

## Dependencies

- Backend presign endpoint → [02-backend-cable-mercury](02-backend-cable-mercury.md)
- User media in community flow → [04-community-and-messaging](04-community-and-messaging.md)
- T440 deployment → [06-hosting-and-operations](06-hosting-and-operations.md)

## Open research

- [Media compression and 4K](open-research/media-compression-and-4k.md) — tier sizing, compression, pipelines, host upgrades
- [NAS storage topology](open-research/nas-storage-topology.md) — optional growth beyond T440; RAID, hybrid drives, MinIO off-box
- FFmpeg thumbnail generation for video posts (covered in media research; implement on NAS)
- Private vs public bucket policy final choice per media class
- MinIO alternatives (Garage, SeaweedFS) if MinIO licensing/ops concerns arise
