# Media Compression and 4K

**Status:** Decided (tiered approach; MVP stays 1080p-friendly)

**Blocks:** Phase 1 poster pipeline, Phase 2–3 community media ([05-media-and-storage](../05-media-and-storage.md), [04-community-and-messaging](../04-community-and-messaging.md))

**Related:** [nas-storage-topology.md](nas-storage-topology.md), [06-hosting-and-operations](../06-hosting-and-operations.md)

## Summary

Cable's planned MVP (10 MB images, 100 MB video, original-file playback) is **not 4K-oriented**. This investigation defines **three media tiers** with distinct compression and storage requirements, compares processing pipelines, and documents host hardware upgrade triggers. **Recommendation:** optimize posters for fast load; accept high-res user photos but serve WebP renditions; cap user video at **1080p H.265** on the self-hosted path unless NAS transcode or cloud HLS is added.

---

## Media tiers

```mermaid
flowchart TB
  subgraph tier1 [Tier1_SystemPosters]
    mercury[Mercury_scrape]
    poster[Event_venue_posters]
  end
  subgraph tier2 [Tier2_BoardImages]
    boardImg[Board_photo_attachments]
  end
  subgraph tier3 [Tier3_VideoUGC]
    boardVid[Board_DM_video_clips]
  end
  mercury --> poster
  boardImg --> minio[MinIO]
  boardVid --> minio
  poster --> minio
```

| Tier | Source | Typical resolution | Viewing context | 4K target? |
|------|--------|-------------------|-----------------|------------|
| **1 — System posters** | Mercury ingest from venue CDNs | 600×900 – 1920×1080 | Event cards, SEO/OG | **No** — optimize for fast load |
| **2 — Board images** | User camera/gallery | 12–48 MP (4K–8K phones) | Thread grid, lightbox | **Accept source; serve renditions** |
| **3 — Board/DM video** | User short clips | 1080p–4K phone video | Inline `<video>` | **Largest impact** — tier limits required |

---

## Storage and bandwidth calculator

Assumptions for **Chattanooga pilot** (adjust for multi-city):

| Parameter | Low | Medium | High |
|-----------|-----|--------|------|
| Active venues | 30 | 60 | 100 |
| Events/month (all venues) | 400 | 800 | 1,500 |
| Board posts/month (all boards) | 200 | 1,000 | 5,000 |
| Posts with image (% ) | 30% | 50% | 60% |
| Posts with video (% ) | 5% | 10% | 15% |
| Avg images per post | 1.5 | 2 | 3 |
| Avg video duration | 30 s | 45 s | 60 s |

### Tier 1 — System posters

| Metric | Value |
|--------|-------|
| Source size (upstream CDN) | 100 KB – 2 MB JPEG |
| **Stored size (recommended)** | 80–200 KB WebP @ max 1200px wide |
| Per event | ~150 KB |
| **Monthly storage (medium)** | 800 events × 150 KB ≈ **120 MB** |
| **Annual growth (medium)** | ≈ **1.5 GB** |

Mercury should resize on ingest; never store 4K poster sources.

### Tier 2 — Board images

| Variant | 4K phone source | Stored per variant |
|---------|-----------------|-------------------|
| Original (optional retain) | 4–12 MB JPEG | As uploaded |
| Display | — | 0.5–2 MB WebP @ 1920px |
| Thumbnail | — | 20–80 KB WebP @ 400px |

| Scenario | Calculation | Monthly new storage |
|----------|-------------|---------------------|
| Medium (retain original + 2 renditions) | 1,000 posts × 50% × 2 imgs × (6 MB orig + 1 MB display + 50 KB thumb) | ≈ **7 GB** |
| Medium (display + thumb only, no original) | 1,000 × 50% × 2 × 1.05 MB | ≈ **1 GB** |
| High (retain originals) | 5,000 × 60% × 3 × 7 MB | ≈ **63 GB** |

**Recommendation:** retain display + thumb by default; retain original only when user opts in or for moderator review queue (config flag).

### Tier 3 — Board/DM video

| Codec / resolution | Bitrate | Size per 60 s clip |
|--------------------|---------|-------------------|
| H.264 4K | 50 Mbps | ~375 MB |
| H.265 4K | 25 Mbps | ~190 MB |
| H.265 1080p | 8 Mbps | ~60 MB |
| H.264 1080p | 12 Mbps | ~90 MB |

Current **100 MB cap** ≈ **15–25 s of 4K H.265** or **~1.5 min of 1080p H.265**.

| Scenario | Calculation | Monthly new storage |
|----------|-------------|---------------------|
| Medium (1080p H.265, 45 s avg, 40 MB/clip) | 1,000 posts × 10% × 40 MB | ≈ **4 GB** |
| Medium (4K H.265 original, 45 s, 140 MB/clip) | 1,000 × 10% × 140 MB | ≈ **14 GB** |
| High (1080p, 60 s) | 5,000 × 15% × 50 MB | ≈ **38 GB** |
| High (4K original retained) | 5,000 × 15% × 190 MB | ≈ **140 GB** |

### Aggregate storage projection (medium scenario, year 1)

| Component | Month 12 cumulative (approx) |
|-----------|------------------------------|
| Posters | 1.5 GB |
| Board images (display + thumb, no originals) | 12 GB |
| Video (1080p H.265) | 48 GB |
| Postgres + backups overhead | 5 GB |
| **Total** | **≈ 65 GB** |

A **T440 data volume** with several TB usable (after RAID) easily covers year-1 medium growth. **4K video originals** or **high** scenario may still push toward **SSD tier or NAS within 6–12 months** for I/O and archive.

### Bandwidth (egress on event night)

External users hit home ISP egress via Cloudflare Tunnel. Model concurrent viewers × stream bitrate:

| Playback | Bitrate | 10 concurrent viewers | 50 concurrent viewers |
|----------|---------|----------------------|----------------------|
| 1080p H.265 MP4 | 8 Mbps | 80 Mbps | 400 Mbps |
| 4K H.265 MP4 | 25 Mbps | 250 Mbps | 1.25 Gbps |
| 1080p via Cloudflare-cached edge | 8 Mbps (origin hit rate ~20%) | ~16 Mbps origin | ~80 Mbps origin |

**Upload (client → MinIO):** at 20 Mbps upstream ISP, a 100 MB clip takes ~40 s; a 200 MB 4K clip takes ~80 s.

---

## Recommended tiered limits

| Tier | Upload accept | Store | Serve | MVP limit |
|------|---------------|-------|-------|-----------|
| **Posters** | Any upstream | WebP ≤1200px | WebP | 2 MB after processing |
| **Board images** | JPEG/PNG/WebP ≤15 MB | thumb + display WebP; optional original | `srcset` display + thumb | 15 MB upload; 10 MB if no renditions yet |
| **Video** | MP4/WebM | 1080p H.265 + FFmpeg thumb WebP | Single MP4 + poster frame | **100 MB**, **60 s max** (MVP) |

**4K path (post-MVP):** accept 4K source → NAS/cloud transcode → HLS ladder (4K + 1080p + 720p). See [nas-storage-topology.md](nas-storage-topology.md).

---

## Processing pipelines

| Option | Upload | Processing | Playback | T440 / NAS fit |
|--------|--------|------------|----------|----------------|
| **A — Original only** (MVP default) | Presign → MinIO | None | Single `<video src>` | OK for 1080p short clips; poor for 4K |
| **B — Client-side transcode** | Compress in browser/app before PUT | None on server | Optimized file stored | **Best single-host fit**; quality varies by device |
| **C — Post-upload worker** | Original → MinIO → async job | H.265 1080p + thumb | Original + fallback | **T440: OK if CPU free**; **NAS Quick Sync: good** |
| **D — Cloud transcoding** | Original → blob | Cloudflare Stream / Mux / Azure Media | HLS/DASH | Best 4K UX; adds cost |

### Recommendation by tier

| Tier | Pipeline | Tooling |
|------|----------|---------|
| Posters | Server resize on Mercury ingest | Sharp (Node) or ImageSharp (.NET) → WebP |
| Board images | B (client) or C (NAS worker) | `browser-image-compression` / Sharp in Docker |
| Video MVP | **B** (client → 1080p) or **A** with strict caps | ffmpeg.wasm or native mobile export |
| Video 4K | **C** on NAS or **D** cloud | FFmpeg + Quick Sync; or Cloudflare Stream |

---

## Compression matrix — images

| Format | Pros | Cons | Use case |
|--------|------|------|----------|
| **JPEG** | Universal, fast encode | Generational loss; no alpha | Legacy poster sources |
| **WebP** | 25–35% smaller than JPEG; wide support | Encode CPU on server | **Default display rendition** |
| **AVIF** | Best compression | Slower encode; Safari gaps on older devices | Future default when support acceptable |
| **Responsive srcset** | Right size per viewport | Multiple stored variants | Board galleries, lightbox |

**Tools:** Sharp / ImageSharp (server), `browser-image-compression` (client), MinIO lifecycle rules for `original/` vs `display/` prefixes.

### Rendition key patterns

```
{citySlug}/{eventId}/{contentHash}.webp                    # Tier 1 poster
user-media/{userId}/{uuid}/original.jpg                    # Tier 2 optional
user-media/{userId}/{uuid}/display.webp                   # Tier 2 serve default
user-media/{userId}/{uuid}/thumb.webp                      # Tier 2 grid
user-media/{userId}/{uuid}/video.mp4                       # Tier 3 playback
user-media/{userId}/{uuid}/poster.webp                     # Tier 3 FFmpeg frame
```

---

## Compression matrix — video

| Approach | Codec | Bitrate (4K) | Browser support | Notes |
|----------|-------|--------------|-----------------|-------|
| Single MP4 (H.264) | AVC | 35–50 Mbps | Universal | Large; poor egress |
| Single MP4 (H.265) | HEVC | 15–25 Mbps | Safari yes; Chrome partial | Smaller; inconsistent web |
| WebM (VP9/AV1) | VP9/AV1 | 12–20 Mbps | Good modern | AV1 encode CPU-heavy |
| HLS/DASH adaptive | Multi-bitrate | 4K + 1080p + 720p + 480p | hls.js / native Safari | **Required for reliable 4K** |
| Client pre-upload transcode | ffmpeg.wasm / native | User picks 1080p | N/A | Offloads server |

**Thumbnail:** `ffmpeg -ss 1 -i input.mp4 -vframes 1 -q:v 2 poster.webp`

---

## Delivery

| Layer | Role |
|-------|------|
| MinIO (T440 or NAS) | Origin for originals + renditions |
| Cloudflare cache | Edge cache for `media.*`; critical for residential egress |
| HTTP Range requests | Required for video seeking |
| CDN origin shield | Required if many concurrent 4K viewers |

---

## Host hardware upgrade matrix

Baseline: Dell EMC PowerEdge T440, Cisco Catalyst 3560-CX LAN, UPS → [06-hosting-and-operations](../06-hosting-and-operations.md).

| Component | MVP baseline | Upgrade path | Trigger |
|-----------|--------------|--------------|---------|
| **Host** | PowerEdge T440 | More RAM / CPU if inventory allows | Postgres + MinIO + Redis concurrently; SignalR |
| **Storage** | 6× 1 TB 7.2k SATA (2 bays free) | Fill bays; add SSD VD for DB/hot media | MinIO > 70% disk; DB latency; 4K originals |
| **Storage I/O** | HDD RAID VD | SSD/NVMe tier for Postgres + hot MinIO | Sustained video egress + concurrent uploads |
| **CPU / transcode** | Client-side 1080p MVP | FFmpeg on T440, NAS (Quick Sync), or cloud | Pipeline C at volume; FFmpeg thumbnails |
| **LAN** | Cisco 3560-CX (1G PoE + SFP) | Faster NIC / dedicated media uplink | Internal media transfer saturation |
| **Network upstream** | 10–35 Mbps home ISP | Fiber / business tier | 4K upload UX |
| **Network egress** | Cloudflare Tunnel | Edge cache rules; CDN origin shield | Event-night viewer saturation |
| **Realtime** | HTTP polling | Redis 512 MB–1 GB on T440 | SignalR, group chat presence |
| **Bulk storage** | T440 bays | **Optional NAS hybrid** | RAID redesign, large archive → [nas-storage-topology.md](nas-storage-topology.md) |

### Architecture tiers (summary)

| Tier | Hardware | Best for |
|------|----------|----------|
| **0 — Single T440** | PowerEdge T440 + Cisco 3560-CX | MVP boards, 1080p clips, client transcode |
| **1a — T440 expanded storage** | More/faster disks on T440 | Growing library; RAID/SSD tier |
| **1b — T440 + NAS compute** | T440 (API/DB) + NAS Docker (MinIO + FFmpeg) | Server-side renditions without cloud |
| **2 — NAS-primary media** | NAS runs media Docker stack | Full self-host media |
| **3 — Hybrid cloud** | On-prem API/DB + cloud blob/CDN | True 4K HLS at scale |

Full NAS topology, drive configs, and TCO → [nas-storage-topology.md](nas-storage-topology.md).

---

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-06-06 | Tiered compression adopted | Posters WebP 1200px; images display+thumb; video 1080p MVP |
| 2026-06-06 | Pipeline B/C for video | Client transcode MVP; NAS FFmpeg when server-side needed |
| 2026-06-06 | 4K deferred on single-host path | Cloud HLS or NAS + Tier 1b required for true 4K playback |
| 2026-08-24 | Host = T440 | Replaced Pi upgrade matrix; same media tier policy |

## Next steps

1. Implement Mercury poster resize (Sharp) before MinIO upload in Phase 1
2. Extend `PostMedia` schema with `displayKey`, `thumbKey`, `posterKey` fields
3. Add client-side image compression in Phase 2 board upload
4. Expand T440 storage (or evaluate NAS) when MinIO projection exceeds ~70% usable volume
5. Document Cloudflare cache rules for `media.*` before Phase 3 video launch
