import { Navigate, useOutletContext } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import { VenueShowsPanel } from '../components/VenueShowsPanel';
import { useEvents } from '../hooks/useCableQueries';
import type { VenueOutletContext } from '../layouts/VenueLayout';
import { buildMusicEventJsonLd, buildPlaceJsonLd } from '../seo/jsonLd';
import { isFutureEventDate } from '../seo/eventDates';
import { absoluteUrl, CITY_NAME, eventPath, pageTitle, venuePath } from '../seo/siteConfig';

export function VenueShowsPage() {
  const { venue, slug } = useOutletContext<VenueOutletContext>();
  const { data: events = [], isLoading } = useEvents();

  if (!venue || !slug) {
    return <Navigate to="/venues" replace />;
  }

  const venueEvents = events
    .filter((e) => e.venueGuid === venue.venueGuid || venue.venueNames.includes(e.venueName))
    .sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? ''));

  const upcomingEvents = venueEvents.filter((e) => isFutureEventDate(e.eventDate));
  const venueUrl = absoluteUrl(venuePath(slug));
  const description = `Upcoming live music at ${venue.displayName} in ${CITY_NAME}. ${venue.address1}, ${venue.address2}.`;

  if (isLoading) {
    return <p style={{ textAlign: 'center', padding: 32 }}>Loading…</p>;
  }

  return (
    <>
      <PageSeo
        title={pageTitle(venue.displayName, `${CITY_NAME} Live Music`)}
        description={description}
        canonicalPath={venuePath(slug)}
        ogImage={venue.heroImgUrl}
        jsonLd={[
          buildPlaceJsonLd(venue, venueUrl),
          ...upcomingEvents.slice(0, 50).map((event) =>
            buildMusicEventJsonLd(event, venue, absoluteUrl(eventPath(slug, event.eventId))),
          ),
        ]}
      />
      <VenueShowsPanel venue={venue} slug={slug} events={venueEvents} />
    </>
  );
}
