import type { CableEvent } from '../api/types';
import type { VenueMeta } from '../constants/venueMeta';
import { cleanArtist } from '../components/HomeEventCard';
import { absoluteUrl, CITY_NAME, SITE_NAME } from './siteConfig';

function parseStreetAndLocality(address1: string, address2: string) {
  const localityMatch = address2.match(/^([^,]+),\s*([A-Z]{2})\s*(\d{5})?/);
  return {
    streetAddress: address1,
    addressLocality: localityMatch?.[1] ?? CITY_NAME,
    addressRegion: localityMatch?.[2] ?? 'TN',
    postalCode: localityMatch?.[3],
    addressCountry: 'US',
  };
}

function eventStartIso(eventDate?: string, eventTime?: string): string | undefined {
  if (!eventDate) return undefined;
  const time = eventTime?.slice(0, 8) ?? '20:00:00';
  return `${eventDate}T${time}`;
}

export function buildPlaceJsonLd(venue: VenueMeta, pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicVenue',
    name: venue.displayName,
    url: pageUrl,
    image: absoluteUrl(venue.heroImgUrl),
    telephone: venue.phoneNumber,
    address: {
      '@type': 'PostalAddress',
      ...parseStreetAndLocality(venue.address1, venue.address2),
    },
  };
}

export function buildMusicEventJsonLd(event: CableEvent, venue: VenueMeta, eventUrl: string) {
  const artist = cleanArtist(event.eventArtist);
  const startDate = eventStartIso(event.eventDate, event.eventTime);

  return {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    name: artist || event.venueName,
    startDate,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url: eventUrl,
    image: event.eventImgSrc ? [event.eventImgSrc] : undefined,
    location: {
      '@type': 'Place',
      name: venue.displayName,
      address: {
        '@type': 'PostalAddress',
        ...parseStreetAndLocality(venue.address1, venue.address2),
      },
    },
    performer: artist
      ? {
          '@type': 'MusicGroup',
          name: artist,
        }
      : undefined,
    offers: event.eventLink
      ? {
          '@type': 'Offer',
          url: event.eventLink,
          availability: 'https://schema.org/InStock',
        }
      : undefined,
  };
}

export function buildWebSiteJsonLd(homeUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: homeUrl,
    description: `Live music events and venue calendars in ${CITY_NAME}, Tennessee.`,
  };
}
