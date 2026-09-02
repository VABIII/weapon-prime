export const SITE_NAME = 'Chattanooga Live Music';
export const CITY_NAME = 'Chattanooga';
export const CITY_CODE = 'CHAT';
export const DEFAULT_DESCRIPTION =
  'Discover live music in Chattanooga — tonight\'s shows, upcoming concerts, and venue calendars for The Signal, Tivoli, Caverns, and more.';

export function siteOrigin(): string {
  const fromEnv = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined') return window.location.origin;
  return 'http://localhost:5173';
}

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${siteOrigin()}${normalized}`;
}

export function venuePath(slug: string): string {
  return `/venues/${slug}`;
}

export function eventPath(slug: string, eventId: number): string {
  return `/venues/${slug}/events/${eventId}`;
}

export function pageTitle(...parts: string[]): string {
  const filtered = parts.filter(Boolean);
  if (filtered.length === 0) return SITE_NAME;
  return `${filtered.join(' | ')} | ${SITE_NAME}`;
}
