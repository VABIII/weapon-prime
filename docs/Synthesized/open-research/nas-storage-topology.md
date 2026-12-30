# NAS Storage Topology

**Status:** Optional growth (T440 is MVP baseline)

**Blocks:** Phase 3+ media volume beyond T440 capacity, server-side transcode at scale ([05-media-and-storage](../05-media-and-storage.md), [06-hosting-and-operations](../06-hosting-and-operations.md))

**Related:** [media-compression-and-4k.md](media-compression-and-4k.md)

## Summary

**MVP host is Dell EMC PowerEdge T440** (not Raspberry Pi). A dedicated NAS remains useful when you need **bulk HDD capacity**, **extra RAID fault tolerance beyond T440 bays**, or **offloaded FFmpeg** without loading the API host. Reference device **[UGREEN NASync DXP4800 Plus](https://nas.ugreen.com/products/ugreen-nasync-dxp4800-plus-nas-storage)** (~$620 diskless) — hybrid HDD + NVMe, Quick Sync, Docker, 10GbE. **Recommendation for growth:** keep Cable API + Postgres on T440; run MinIO + FFmpeg on NAS only if media I/O or capacity warrants it (Topology 2).

---

## Reference hardware — UGREEN DXP4800 Plus

| Spec | Value | Cable relevance |
|------|-------|-----------------|
| SATA bays | 4× 3.5"/2.5" | Bulk HDD or SATA SSD pool |
| M.2 NVMe | 2× PCIe Gen 4 | SSD cache or hot-tier pool |
| CPU | Intel Pentium Gold 8505 (5C/6T) | Quick Sync; Docker workloads |
| RAM | 8 GB DDR5 (max 64 GB) | MinIO + transcode + optional Redis |
| Network | 1× 10GbE + 1× 2.5GbE | Fast internal transfers |
| RAID | JBOD / 0 / 1 / 5 / 6 / 10 | RAID 5 default for 4-bay bulk |
| OS | UGOS Pro (Docker, VM) | MinIO, FFmpeg, backup containers |
| Power | ~42 W active / ~18 W idle | 24/7 operation |
| Price | ~$620 diskless | Drives extra |

### Alternatives compared

| Model | Differentiator | When to choose |
|-------|----------------|----------------|
| **DXP480T Plus** (~$850) | 4× M.2 SSD only; no HDD bays | All-flash MinIO; lowest latency |
| **DXP4800 Pro** (~$680) | Core i5-1235U | Multi-stream 4K HLS transcode |
| **DXP2800** (~$370) | 2 SATA + 2 M.2; N100; 2.5GbE only | Budget hybrid; lighter transcode |
| **Synology DS923+** (~$600+) | Mature DSM; 10GbE needs add-in card | Prefer proven NAS software over raw specs |
| **Expand T440 first** | Fill empty bays; add SSD VD | Prefer before buying NAS if capacity fits |

### Drive layout options

Diskless NAS + drives (prices approximate, 2026):

| Config | Drives | Usable (approx) | Est. total cost | Best for |
|--------|--------|-----------------|-----------------|----------|
| **A — Budget bulk (HDD)** | 4× 4 TB NAS HDD (WD Red Plus / Seagate IronWolf) RAID 5 | ~12 TB | $620 + $400 ≈ **$1,020** | Poster archive, video originals, cold tier |
| **B — Hybrid (recommended if buying NAS)** | 4× 8 TB HDD RAID 5 + 2× 1 TB NVMe (cache/hot) | ~24 TB + 1–2 TB fast | $620 + $800 + $120 ≈ **$1,540** | Recent media on NVMe; originals on HDD |
| **C — Performance (SSD)** | 4× 4 TB SATA SSD RAID 5 | ~12 TB | $620 + $1,200 ≈ **$1,820** | All-MinIO on SSD; event-night reads |

### RAID guidance

| RAID | Usable (4× 8 TB) | Fault tolerance | Use when |
|------|------------------|-----------------|----------|
| **RAID 5** | ~24 TB | 1 drive failure | **Default** — capacity + protection |
| **RAID 10** | ~16 TB | 1 per mirror pair | Speed priority; can afford 50% overhead |
| **RAID 1** (2 drives) | 8 TB | 1 drive | Minimum viable redundancy |

**M.2 slots:** use as **read/write cache** for HDD pool (UGOS feature) **or** dedicated volume for Docker, MinIO metadata, transcode temp files, and hot bucket.

**RAID ≠ backup.** Encrypted off-NAS backup of Postgres + critical MinIO buckets remains mandatory.

---

## Integration topologies

```mermaid
flowchart TB
  users[Users]
  tunnel[CloudflareTunnel]
  t440[T440_CableApi_Postgres]
  nas[UGREEN_NAS]

  users --> tunnel
  tunnel --> t440
  t440 -->|presign_S3_API| nas

  subgraph nasDocker [NAS_Docker]
    minio[MinIO]
    ffmpeg[FFmpeg_worker]
    backup[Backup_jobs]
  end
  nas --> nasDocker
```

| # | T440 role | NAS role | Pros | Cons |
|---|-----------|----------|------|------|
| **0** | Full stack on T440 | None | **MVP default** | Capacity limited to T440 bays |
| **1** | API + Postgres + MinIO; NAS = NFS mount | Bulk volume only | Minimal NAS ops | Extra hop; NFS latency |
| **2** | API + Postgres only | Docker: MinIO, FFmpeg, backups | **Offloads I/O and transcode** | Two devices; media URL routing |
| **3** | Mercury optional | Full stack: Cable + Postgres + MinIO | Single powerful host | UGOS maturity; Postgres on HDD |
| **4** | API + Postgres | MinIO tiered: NVMe hot + HDD cold buckets | Cost-efficient at scale | Lifecycle config complexity |

### Recommendation: start Topology 0; move to Topology 2 when needed

- Cable API issues presigned URLs against MinIO (same S3 API; endpoint config change only when MinIO moves)
- `media.*` Cloudflare Tunnel rule points to the MinIO host reverse proxy (T440 or NAS)
- FFmpeg worker watches MinIO upload events → generates `display.webp`, `thumb.webp`, `poster.webp`, optional 1080p fallback
- Nightly restic/rclone backup: Postgres + MinIO off-site (NAS can be intermediate backup share)

---

## Network notes

LAN access switch is **Cisco Catalyst 3560-CX** (1G PoE + SFP). Prefer a dedicated link between T440 and NAS if MinIO moves off-box; avoid hairpinning large media through unnecessary hops.

| Layout | Internal traffic | External egress path |
|--------|------------------|----------------------|
| MinIO on T440 | Local disk | Users → Tunnel → T440 |
| MinIO on NAS | Presign/auth on T440; media from NAS | Users → Tunnel → NAS proxy |
| MinIO on T440, NAS = NFS | Every read/write crosses LAN | Users → Tunnel → T440 → NFS |

---

## NAS processing capabilities

| Workload | DXP4800 Plus fit | Notes |
|----------|------------------|-------|
| Image resize → WebP | Good | Sharp in Docker |
| FFmpeg thumbnail | Good | Quick Sync or CPU |
| 4K → 1080p transcode (1–2 streams) | Good | Vendor: multiple 4K→1080p via Quick Sync |
| Multi-user 4K HLS ladder (event night) | Marginal | Upgrade to DXP4800 Pro or cloud |
| MinIO S3 presigned PUT/GET | Good | Drop-in for Cable presign logic |

---

## Architecture tiers (hardware)

| Tier | Hardware | Best for |
|------|----------|----------|
| **0 — Single T440** | PowerEdge T440 + Cisco 3560-CX | **MVP**; 1080p client transcode |
| **1a — T440 expanded storage** | More/faster disks on T440 | Growing library; better DB I/O |
| **1b — T440 + NAS compute** | T440 (API/DB) + NAS Docker (MinIO + FFmpeg) | Server-side renditions without cloud |
| **2 — NAS-primary media** | NAS runs media Docker stack | Full self-host media |
| **3 — Hybrid cloud** | On-prem API/DB; cloud blob + CDN for HLS | Many concurrent 4K viewers |

### Upgrade triggers

| Trigger | Action |
|---------|--------|
| MinIO > **70%** of T440 data volume | Expand T440 bays/SSD; or procure NAS Config A or B |
| Need **RAID** redesign / hot spare | PERC VD on T440; or NAS with RAID 5 |
| Server-side **FFmpeg** / thumbnails at volume | FFmpeg on T440 or NAS Topology 2 |
| Event-night **egress saturation** | Cloudflare cache + consider cloud origin for hot media |
| **4K HLS** to 50+ concurrent viewers | Tier 3 hybrid cloud or stronger NAS |

---

## 3-year TCO comparison (approximate)

Assumptions: $0.15/kWh; medium media growth from [media-compression-and-4k.md](media-compression-and-4k.md); excludes ISP. Hardware purchase sunk costs for T440/switch not repeated here.

| Option | Upfront add-on | Power (3 yr) | 3-yr add-on | Notes |
|--------|----------------|--------------|-------------|-------|
| **T440 expand** — SSDs / more HDDs | Drive cost only | Server already on | Drive cost | Prefer first |
| **T440 + NAS Config B + UPS** | ~$1,650 | ~$110 (NAS ~30W avg) | **~$1,760** | ~24 TB usable; RAID 5 |
| **Cloud blob** — 500 GB storage + 2 TB egress/mo | $0 | ~$1,800–3,600 | **~$1,800–3,600** | Scales with egress |
| **Cloudflare Stream** — 1000 min stored + delivery | $0 | ~$500–2,000+ | Variable | Best 4K UX; vendor lock-in |

NAS wins on **$/TB** for large local libraries. Cloud wins when **egress spikes** are unpredictable.

---

## Network and exposure

| Concern | Approach |
|---------|----------|
| External `media.*` | Cloudflare Tunnel → MinIO host Caddy |
| Internal T440↔NAS | Same Cisco LAN / dedicated uplink; static IPs |
| Cache headers | `Cache-Control: public, max-age=86400` on display renditions; shorter on presigned URLs |
| Security | MinIO credentials; NAS firewall; no admin UI exposed publicly |

---

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| 2026-06-06 | DXP4800 Plus as reference NAS | Hybrid Config B for investigation baseline |
| 2026-06-06 | Topology 2 recommended (Pi era) | MinIO + FFmpeg on NAS; API/DB on compute host |
| 2026-06-06 | MinIO on NAS (not Pi proxy) | Mitigated Pi 1 GbE bottleneck |
| 2026-08-24 | T440 is MVP baseline | Pi retired; NAS optional after expanding T440 |

## Next steps

1. Prefer expanding T440 storage before NAS procurement
2. Draft Docker Compose overlay for NAS only if MinIO moves off T440
3. Test Cloudflare Tunnel routing to MinIO host before Phase 3 video launch
4. Document drive compatibility for T440 caddies and any future NAS in ops runbook
