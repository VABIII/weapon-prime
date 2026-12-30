/**
 * Generates sitemap index + partitions from Cable events.
 * Run before production build, or after Mercury ingest updates.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const publicDir = join(root, 'public');

const VENUE_SLUGS = ['walker', 'soldier', 'signal', 'caverns', 'barkinglegs', 'barrelhouse', 'tivoli'];

const VENUE_GUID_TO_SLUG = {
  '11111111-1111-4111-8111-111111110001': 'signal',
  '11111111-1111-4111-8111-111111110002': 'barkinglegs',
  '11111111-1111-4111-8111-111111110003': 'barrelhouse',
  '11111111-1111-4111-8111-111111110004': 'soldier',
  '11111111-1111-4111-8111-111111110005': 'walker',
  '11111111-1111-4111-8111-111111110006': 'tivoli',
  '11111111-1111-4111-8111-111111110007': 'caverns',
};

function loadEnvFile(name) {
  const values = {};
  try {
    const text = readFileSync(join(root, name), 'utf8');
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      values[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    }
  } catch {
    // optional file
  }
  return values;
}

function env() {
  return {
    ...loadEnvFile('.env'),
    ...loadEnvFile('.env.development'),
    ...loadEnvFile('.env.production'),
    ...process.env,
  };
}

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(loc, lastmod) {
  const lines = ['  <url>', `    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) lines.push(`    <lastmod>${lastmod}</lastmod>`);
  lines.push('  </url>');
  return lines.join('\n');
}

function wrapUrlset(entries) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

function isActiveEventDate(iso) {
  if (!iso) return false;
  const endOfDay = new Date(`${iso}T23:59:59`);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return endOfDay >= startOfToday;
}

function slugForEvent(event) {
  return VENUE_GUID_TO_SLUG[event.venueGuid];
}

async function fetchEvents(cableBaseUrl) {
  try {
    const res = await fetch(`${cableBaseUrl}/api/events`);
    if (!res.ok) {
      console.warn(`Cable events fetch failed: HTTP ${res.status}`);
      return [];
    }
    return await res.json();
  } catch (err) {
    console.warn(`Cable events fetch failed: ${err.message}`);
    return [];
  }
}

async function main() {
  const cfg = env();
  const siteUrl = (cfg.VITE_SITE_URL || 'https://chattanoogalivemusic.org').replace(/\/$/, '');
  const cableUrl = (cfg.VITE_CABLE_BASE_URL || 'http://localhost:5265').replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const events = await fetchEvents(cableUrl);
  const activeEvents = events.filter((e) => isActiveEventDate(e.eventDate));

  const staticEntries = ['/', '/about', '/venues'].map((path) => urlEntry(`${siteUrl}${path}`, today));
  writeFileSync(join(publicDir, 'sitemap-static.xml'), wrapUrlset(staticEntries));

  const venueEntries = VENUE_SLUGS.map((slug) => urlEntry(`${siteUrl}/venues/${slug}`, today));
  writeFileSync(join(publicDir, 'sitemap-venues.xml'), wrapUrlset(venueEntries));

  const eventEntries = activeEvents
    .map((event) => {
      const slug = slugForEvent(event);
      if (!slug) return null;
      return urlEntry(`${siteUrl}/venues/${slug}/events/${event.eventId}`, event.eventDate ?? today);
    })
    .filter(Boolean);
  writeFileSync(join(publicDir, 'sitemap-events-chat.xml'), wrapUrlset(eventEntries));

  const index = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <sitemap><loc>${escapeXml(`${siteUrl}/sitemap-static.xml`)}</loc><lastmod>${today}</lastmod></sitemap>`,
    `  <sitemap><loc>${escapeXml(`${siteUrl}/sitemap-venues.xml`)}</loc><lastmod>${today}</lastmod></sitemap>`,
    `  <sitemap><loc>${escapeXml(`${siteUrl}/sitemap-events-chat.xml`)}</loc><lastmod>${today}</lastmod></sitemap>`,
    '</sitemapindex>',
    '',
  ].join('\n');
  writeFileSync(join(publicDir, 'sitemap.xml'), index);

  const robots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /login',
    'Disallow: /messages',
    'Disallow: /venues/*/community',
    'Disallow: /venues/*/events/*/community',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
  writeFileSync(join(publicDir, 'robots.txt'), robots);

  console.log(`Wrote sitemaps for ${siteUrl} (${activeEvents.length} active events).`);
}

await main();
