import { Box, Link as MuiLink } from '@mui/material';
import { Link as RouterLink, Navigate, useOutletContext, useParams } from 'react-router-dom';
import { EventPosterImg } from '../components/EventPosterImg';
import { cleanArtist, formatEventDate, formatEventTime } from '../components/HomeEventCard';
import { PageSeo } from '../components/PageSeo';
import { EventCard, EventDetailsStyles, EventLinkStyles, EventTextStyles, TitleStyles } from '../components/venueComponents';
import { useEvents } from '../hooks/useCableQueries';
import type { VenueOutletContext } from '../layouts/VenueLayout';
import { buildMusicEventJsonLd } from '../seo/jsonLd';
import { absoluteUrl, CITY_NAME, eventPath, pageTitle } from '../seo/siteConfig';

export function EventDetailPage() {
  const { eventId: rawEventId } = useParams();
  const eventId = rawEventId ? Number.parseInt(rawEventId, 10) : NaN;
  const { venue, slug } = useOutletContext<VenueOutletContext>();
  const { data: events = [], isLoading } = useEvents();
  const event = events.find((e) => e.eventId === eventId);

  if (!Number.isFinite(eventId) || !venue || !slug) {
    return <Navigate to="/venues" replace />;
  }

  if (isLoading) {
    return <p style={{ textAlign: 'center', padding: 32 }}>Loading…</p>;
  }

  if (!event) {
    return <Navigate to={`/venues/${slug}`} replace />;
  }

  const artist = cleanArtist(event.eventArtist);
  const canonicalPath = eventPath(slug, eventId);
  const eventUrl = absoluteUrl(canonicalPath);
  const description = `${artist} live at ${venue.displayName} in ${CITY_NAME} on ${formatEventDate(event.eventDate)}. Get tickets and show details.`;

  return (
    <>
      <PageSeo
        title={pageTitle(artist, venue.displayName)}
        description={description}
        canonicalPath={canonicalPath}
        ogType="website"
        ogImage={event.eventImgSrc ?? venue.heroImgUrl}
        jsonLd={buildMusicEventJsonLd(event, venue, eventUrl)}
      />
      <Box sx={{ maxWidth: 720, mx: 'auto', p: 2 }}>
        <EventCard hoverShadow={10}>
          <EventPosterImg src={event.eventImgSrc} venueName={event.venueName} alt={artist} />
          <TitleStyles variant="h4">{artist}</TitleStyles>
          <EventDetailsStyles container spacing={2}>
            {event.eventLink && (
              <Box>
                <EventLinkStyles href={event.eventLink} target="_blank" rel="noopener noreferrer">
                  Get Tickets
                </EventLinkStyles>
              </Box>
            )}
            <EventTextStyles variant="h6">{formatEventDate(event.eventDate)}</EventTextStyles>
            <EventTextStyles variant="h6">{formatEventTime(event.eventTime)}</EventTextStyles>
            <EventTextStyles variant="h6">{event.venueName}</EventTextStyles>
            <MuiLink component={RouterLink} to={`/venues/${slug}`} sx={{ display: 'block', mt: 1 }}>
              All shows at {venue.displayName}
            </MuiLink>
            <MuiLink component={RouterLink} to={`/venues/${slug}/events/${eventId}/community`} sx={{ display: 'block', mt: 1 }}>
              Discussion
            </MuiLink>
          </EventDetailsStyles>
        </EventCard>
      </Box>
    </>
  );
}
