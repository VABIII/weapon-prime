import type { VenueEvent } from './venue-scrapers';
import { DateNormalizer } from './venue-scrapers/date-normalizer';
import { resolveVenueGuid } from './cable-constants';

export type CableIngestItem = {
  venueGuid: string;
  eventArtist?: string;
  eventDate: string;
  eventTime?: string;
  eventLink?: string;
  eventImgSrc?: string;
};

/**
 * Normalize scraped date strings to yyyy-MM-dd for Cable ingest.
 */
export function normalizeToIsoDate(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  const s = raw.trim();
  if (s.toLowerCase().includes('error')) return null;

  const isoStart = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoStart) return isoStart[1];

  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (us) {
    const mm = us[1].padStart(2, '0');
    const dd = us[2].padStart(2, '0');
    const yyyy = us[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }

  return null;
}

/**
 * Best-effort time for Cable (HH:mm or HH:mm:ss). Skips garbage / error placeholders.
 */
export function normalizeEventTime(raw: string | undefined): string | undefined {
  if (!raw?.trim()) return undefined;
  const s = raw.trim();
  if (s.toLowerCase().includes('error')) return undefined;

  const m24 = s.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!m24) return undefined;

  let h = parseInt(m24[1], 10);
  const min = m24[2];
  const sec = m24[3] ?? '';
  const ap = m24[4]?.toUpperCase();
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;

  const hh = h.toString().padStart(2, '0');
  return sec ? `${hh}:${min}:${sec}` : `${hh}:${min}`;
}

export function venueEventToCableIngestItem(
  scraperKey: string,
  e: VenueEvent
): CableIngestItem | null {
  const items = venueEventToCableIngestItems(scraperKey, e);
  return items[0] ?? null;
}

export function venueEventToCableIngestItems(
  scraperKey: string,
  e: VenueEvent
): CableIngestItem[] {
  const venueGuid = resolveVenueGuid(scraperKey, e.eventVenue);
  if (!venueGuid) {
    console.warn(`No Cable VenueGuid for scraper=${scraperKey} venue=${e.eventVenue}`);
    return [];
  }

  const normalizedDates = DateNormalizer.expandEventDates(e.eventDate);
  const eventTime = normalizeEventTime(e.eventTime);
  const link = e.eventLink?.trim();
  const artist = e.eventArtist?.trim();

  const out: CableIngestItem[] = [];
  for (const normalized of normalizedDates) {
    const eventDate = normalizeToIsoDate(normalized);
    if (!eventDate) {
      console.warn(`Skipping event (unparseable date): ${e.eventArtist?.slice(0, 40)}`);
      continue;
    }
    out.push({
      venueGuid,
      eventArtist: artist || undefined,
      eventDate,
      eventTime,
      eventLink: link || undefined,
      eventImgSrc: e.eventImgSrc?.trim() || undefined,
    });
  }
  return out;
}

export function venueEventsToCableIngestItems(
  scraperKey: string,
  events: VenueEvent[]
): CableIngestItem[] {
  const out: CableIngestItem[] = [];
  for (const ev of events) {
    out.push(...venueEventToCableIngestItems(scraperKey, ev));
  }
  return out;
}
