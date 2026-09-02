import * as Minio from 'minio';
import sharp from 'sharp';
import crypto from 'crypto';

export type PosterPipelineConfig = {
  endpoint: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  publicBaseUrl: string;
  useSsl: boolean;
};

function configFromEnv(): PosterPipelineConfig | null {
  const accessKey = process.env.MINIO_ACCESS_KEY;
  const secretKey = process.env.MINIO_SECRET_KEY;
  if (!accessKey || !secretKey) return null;

  return {
    endpoint: process.env.MINIO_ENDPOINT || 'localhost:9000',
    accessKey,
    secretKey,
    bucket: process.env.MINIO_POSTERS_BUCKET || 'clm-posters',
    publicBaseUrl: (process.env.MINIO_PUBLIC_BASE_URL || 'http://localhost:9000').replace(/\/$/, ''),
    useSsl: process.env.MINIO_USE_SSL === 'true',
  };
}

function createClient(cfg: PosterPipelineConfig) {
  const [host, portStr] = cfg.endpoint.split(':');
  return new Minio.Client({
    endPoint: host,
    port: portStr ? parseInt(portStr, 10) : cfg.useSsl ? 443 : 9000,
    useSSL: cfg.useSsl,
    accessKey: cfg.accessKey,
    secretKey: cfg.secretKey,
  });
}

export async function ensurePosterBucket(client: Minio.Client, bucket: string) {
  const exists = await client.bucketExists(bucket);
  if (!exists) await client.makeBucket(bucket, 'us-east-1');
}

/**
 * Download, resize to max 1200px WebP, upload to MinIO. Returns public HTTPS URL or original on failure.
 */
export async function processPosterUrl(
  sourceUrl: string | undefined,
  citySlug: string,
  contentKey: string
): Promise<string | undefined> {
  if (!sourceUrl?.trim()) return undefined;

  const cfg = configFromEnv();
  if (!cfg) {
    console.warn('MinIO not configured; keeping upstream poster URL.');
    return sourceUrl;
  }

  try {
    const res = await fetch(sourceUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    const webp = await sharp(buffer).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const hash = crypto.createHash('sha256').update(webp).digest('hex').slice(0, 16);
    const objectKey = `${citySlug}/${contentKey}/${hash}.webp`;

    const client = createClient(cfg);
    await ensurePosterBucket(client, cfg.bucket);
    await client.putObject(cfg.bucket, objectKey, webp, webp.length, { 'Content-Type': 'image/webp' });

    return `${cfg.publicBaseUrl}/${cfg.bucket}/${objectKey}`;
  } catch (err) {
    console.warn(`Poster pipeline failed for ${sourceUrl.slice(0, 60)}…`, err);
    return sourceUrl;
  }
}

export async function processPosterBatch<T extends { eventImgSrc?: string; eventArtist?: string; eventDate?: string }>(
  items: T[],
  citySlug: string,
  scraperKey: string
): Promise<T[]> {
  const out: T[] = [];
  for (const item of items) {
    const keyBase = `${scraperKey}-${(item.eventArtist ?? 'event').slice(0, 40)}-${item.eventDate ?? 'nodate'}`;
    const safeKey = keyBase.replace(/[^a-zA-Z0-9-_]/g, '_').slice(0, 80);
    const url = await processPosterUrl(item.eventImgSrc, citySlug, safeKey);
    out.push({ ...item, eventImgSrc: url });
  }
  return out;
}
