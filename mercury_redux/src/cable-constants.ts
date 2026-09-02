/**
 * Stable VenueGuid values from Cable migration SetVenueGuidsAndEventDedupIndex.
 * @see cable/docs/05-mercury-integration.md
 */
export const VENUE_GUID_BY_SCRAPER_KEY: Record<string, string> = {
  signal: '11111111-1111-4111-8111-111111110001',
  barkinglegs: '11111111-1111-4111-8111-111111110002',
  barrelhouse: '11111111-1111-4111-8111-111111110003',
  soldier: '11111111-1111-4111-8111-111111110004',
  walker: '11111111-1111-4111-8111-111111110005',
  tivoli: '11111111-1111-4111-8111-111111110006',
  caverns: '11111111-1111-4111-8111-111111110007',
};

/** Maps scraped eventVenue display names to Cable VenueGuid (Tivoli site lists multiple venues). */
export const VENUE_GUID_BY_EVENT_VENUE_NAME: Record<string, string> = {
  'The Signal': VENUE_GUID_BY_SCRAPER_KEY.signal,
  'Barking Legs Theater': VENUE_GUID_BY_SCRAPER_KEY.barkinglegs,
  'The Barking Legs Theater': VENUE_GUID_BY_SCRAPER_KEY.barkinglegs,
  'Barrelhouse Ballroom': VENUE_GUID_BY_SCRAPER_KEY.barrelhouse,
  'The Barrel House Ball Room': VENUE_GUID_BY_SCRAPER_KEY.barrelhouse,
  'Soldiers and Sailors Memorial Auditorium': VENUE_GUID_BY_SCRAPER_KEY.soldier,
  'The Walker Theatre': VENUE_GUID_BY_SCRAPER_KEY.walker,
  'The Tivoli Theatre': VENUE_GUID_BY_SCRAPER_KEY.tivoli,
  'The Caverns': VENUE_GUID_BY_SCRAPER_KEY.caverns,
};

export function venueGuidForScraperKey(venueKey: string): string | undefined {
  return VENUE_GUID_BY_SCRAPER_KEY[venueKey.toLowerCase()];
}

export function venueGuidForEventVenueName(eventVenue: string | undefined): string | undefined {
  if (!eventVenue?.trim()) return undefined;
  const trimmed = eventVenue.trim();
  if (VENUE_GUID_BY_EVENT_VENUE_NAME[trimmed]) return VENUE_GUID_BY_EVENT_VENUE_NAME[trimmed];
  const lower = trimmed.toLowerCase();
  const match = Object.entries(VENUE_GUID_BY_EVENT_VENUE_NAME).find(
    ([name]) => name.toLowerCase() === lower
  );
  return match?.[1];
}

export function resolveVenueGuid(scraperKey: string, eventVenue?: string): string | undefined {
  return venueGuidForEventVenueName(eventVenue) ?? venueGuidForScraperKey(scraperKey);
}
