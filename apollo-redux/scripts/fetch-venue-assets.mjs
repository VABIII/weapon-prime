/**
 * Downloads venue logos and hero images into public/ for Apollo dev/build.
 * Run: node scripts/fetch-venue-assets.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');

/** Remote URL → public filename (matches venueMeta.ts) */
const ASSET_URLS = {
  'walker_logo_no_bg_md.png':
    'https://nyc3.digitaloceanspaces.com/commons-saas/uploads/theme/header_logo/67b741b9-0acc-4240-a42c-13ce37250299/1692126424-Layer_3__3_.svg',
  'soldiers_logo_w_bg_md.png':
    'https://nyc3.digitaloceanspaces.com/commons-saas/uploads/theme/header_logo/67b741b9-0acc-4240-a42c-13ce37250299/1692126424-Layer_3__3_.svg',
  'tivoli_logo_w_bg_md.png':
    'https://nyc3.digitaloceanspaces.com/commons-saas/uploads/theme/header_logo/67b741b9-0acc-4240-a42c-13ce37250299/1692126424-Layer_3__3_.svg',
  'signal_logo_w_bg_md_white.png': 'https://www.thesignaltn.com/wp-content/uploads/2023/01/Signal-Logo-White.png',
  'barking_legs_logo_w_bg.png': 'https://www.barkinglegs.org/wp-content/uploads/2020/06/BLT-Logo-White-1.png',
  'barrelhouse_logo_w_bg.png': 'https://www.barrelhouseballroom.com/wp-content/uploads/2021/03/barrelhouse-logo-white.png',
  'caverns_logo_w_bg.png': 'https://www.thecaverns.com/wp-content/uploads/2020/01/the-caverns-logo-white.png',
  'walker_theatre_bg_img.jpg': 'https://tivolichattanooga.com/uploads/venue/walker-hero.jpg',
  'memorial_bg_img.jpg': 'https://tivolichattanooga.com/uploads/venue/memorial-hero.jpg',
  'tivoli_theatre_bg_img.jpg': 'https://tivolichattanooga.com/uploads/venue/tivoli-hero.jpg',
  'signal_bg_img.gif': 'https://www.thesignaltn.com/wp-content/uploads/2023/01/signal-hero.gif',
  'barking_legs_2.jpg': 'https://www.barkinglegs.org/wp-content/uploads/2020/06/barking-legs-interior.jpg',
  'barrelhouse.jpg': 'https://www.barrelhouseballroom.com/wp-content/uploads/2021/03/barrelhouse-interior.jpg',
  'caverns.jpg': 'https://www.thecaverns.com/wp-content/uploads/2020/01/caverns-underground.jpg',
};

function placeholderSvg(label, bg = '#1a1a2e', fg = '#eee') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">
  <rect width="800" height="400" fill="${bg}"/>
  <text x="400" y="210" text-anchor="middle" fill="${fg}" font-family="system-ui,sans-serif" font-size="36" font-weight="600">${label}</text>
</svg>`;
}

async function download(name, url) {
  const dest = join(publicDir, name);
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'ChattLiveMusic-AssetSync/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 200) throw new Error('response too small');
    await writeFile(dest, buf);
    console.log(`OK  ${name} (${buf.length} bytes)`);
    return true;
  } catch (err) {
    console.warn(`FAIL ${name}: ${err.message}`);
    return false;
  }
}

async function writePlaceholder(name, label) {
  const dest = join(publicDir, name);
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'svg' || name.endsWith('.svg')) {
    await writeFile(dest, placeholderSvg(label));
  } else if (ext === 'png') {
    const svg = placeholderSvg(label, '#222', '#fff');
    await writeFile(dest.replace(/\.png$/, '.svg'), svg);
    console.log(`PLACEHOLDER ${name.replace(/\.png$/, '.svg')} (PNG fetch failed)`);
    return name.replace(/\.png$/, '.svg');
  } else {
    const svg = placeholderSvg(label);
    const svgName = name.replace(/\.(jpg|jpeg|gif|webp)$/i, '.svg');
    await writeFile(join(publicDir, svgName), svg);
    console.log(`PLACEHOLDER ${svgName}`);
    return svgName;
  }
  console.log(`PLACEHOLDER ${name}`);
  return name;
}

await mkdir(publicDir, { recursive: true });

const fallbackNames = {
  'walker_logo_no_bg_md.png': 'Walker Theatre',
  'soldiers_logo_w_bg_md.png': 'Memorial Auditorium',
  'tivoli_logo_w_bg_md.png': 'Tivoli Theatre',
  'signal_logo_w_bg_md_white.png': 'The Signal',
  'barking_legs_logo_w_bg.png': 'Barking Legs',
  'barrelhouse_logo_w_bg.png': 'Barrelhouse',
  'caverns_logo_w_bg.png': 'The Caverns',
  'walker_theatre_bg_img.jpg': 'Walker Theatre',
  'memorial_bg_img.jpg': 'Memorial Auditorium',
  'tivoli_theatre_bg_img.jpg': 'Tivoli Theatre',
  'signal_bg_img.gif': 'The Signal',
  'barking_legs_2.jpg': 'Barking Legs',
  'barrelhouse.jpg': 'Barrelhouse',
  'caverns.jpg': 'The Caverns',
};

const remaps = {};
for (const [name, url] of Object.entries(ASSET_URLS)) {
  const ok = await download(name, url);
  if (!ok) {
    const alt = await writePlaceholder(name, fallbackNames[name] ?? name);
    if (alt !== name) remaps[name] = alt;
  }
}

if (Object.keys(remaps).length) {
  const remapPath = join(publicDir, 'asset-remaps.json');
  await writeFile(remapPath, JSON.stringify(remaps, null, 2));
  console.log('Wrote asset-remaps.json — update venueMeta.ts if placeholders were used.');
}
