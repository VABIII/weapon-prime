# 07 — MinIO Media Pipeline

## Purpose

Poster storage for Mercury ingest and future user media uploads.

## Local stack

MinIO runs via `cable/docker-compose.yml`:

| Setting | Dev value |
|---------|-----------|
| API | http://localhost:9000 |
| Console | http://localhost:9001 |
| Root user | clm_minio |
| Root password | clm_minio_dev_secret |

## Buckets

| Bucket | Writer | Reader | Access |
|--------|--------|--------|--------|
| clm-posters | Mercury poster pipeline | Apollo event cards (browser GET) | **Public read** (dev) |
| clm-user-media | Cable presign (Phase 2+) | Authenticated users | Private |

Buckets are auto-created by Cable API startup (`MinioStorageService.EnsureBucketsAsync`).

## Poster public read (required for Apollo)

Apollo loads poster URLs directly in the browser (`<img src={eventImgSrc} />`). The `clm-posters` bucket must allow anonymous `GetObject`.

Cable API applies a public-read bucket policy on startup for `clm-posters` only. On first Cable start after a fresh MinIO volume, check logs for:

```text
Applied public read policy on MinIO bucket clm-posters
```

Verify a poster URL returns 200 (not 403):

```bash
curl -sI "http://localhost:9000/clm-posters/chat/signal-Skillet___The_Signal-March_15__2026/bdb4b9542daceff1.webp" | head -3
```

If policy is missing (e.g. after wiping `cable_minio_data`), restart Cable API or run from `mercury_redux/`:

```bash
node --input-type=module -e "import * as Minio from 'minio'; const c=new Minio.Client({endPoint:'localhost',port:9000,useSSL:false,accessKey:'clm_minio',secretKey:'clm_minio_dev_secret'}); const p=JSON.stringify({Version:'2012-10-17',Statement:[{Effect:'Allow',Principal:{AWS:['*']},Action:['s3:GetObject'],Resource:['arn:aws:s3:::clm-posters/*']}]}); await c.setBucketPolicy('clm-posters',p); console.log('policy set');"
```

`clm-user-media` stays private; reads use presigned URLs from Cable.

## Poster key pattern

```text
clm-posters/chat/{scraperKey}-{artist}-{date}/{hash}.webp
```

Max width 1200px WebP (Sharp in Mercury).

## Cable configuration

`CableApi/appsettings.Development.json`:

```json
"Minio": {
  "Endpoint": "localhost:9000",
  "AccessKey": "clm_minio",
  "SecretKey": "clm_minio_dev_secret",
  "PublicBaseUrl": "http://localhost:9000",
  "PostersBucket": "clm-posters",
  "UserMediaBucket": "clm-user-media"
}
```

## Mercury configuration

See runbook 05 — `MINIO_*` env vars in `mercury_redux/.env`.

## Verification

```bash
curl -sf http://localhost:9000/minio/health/live
```

After Mercury run, open MinIO console → bucket `clm-posters` → objects present.

## Production note

Expose `media.yourdomain.com` via Cloudflare Tunnel in Phase 5; set `MINIO_PUBLIC_BASE_URL` accordingly. Keep posters publicly readable or serve via CDN with cache rules.
