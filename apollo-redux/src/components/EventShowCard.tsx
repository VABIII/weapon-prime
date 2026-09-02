import { Link as RouterLink } from 'react-router-dom';
import type { CableEvent } from '../api/types';
import { eventPath } from '../seo/siteConfig';
import {
  HomeCardBoxStyles,
  HomeCardLinkStyles,
  HomeCardTextStyles,
  HomeCardTitleStyles,
  HomeEventCardRoot,
} from './styledComponents';
import { EventPosterImg } from './EventPosterImg';
import { cleanArtist, formatEventDate, formatEventTime } from './HomeEventCard';

type Props = {
  event: CableEvent;
  ticketLabel?: string;
  slug?: string;
};

export function EventShowCard({ event, ticketLabel = 'Get Tickets', slug }: Props) {
  const title = (
    <HomeCardTitleStyles variant="h4">{cleanArtist(event.eventArtist)}</HomeCardTitleStyles>
  );

  return (
    <HomeEventCardRoot hoverShadow={10}>
      <EventPosterImg
        src={event.eventImgSrc}
        venueName={event.venueName}
        alt=""
        sx={{
          maxWidth: { xs: '40%', sm: '33%' },
          borderRadius: 10,
          m: 2,
          mb: 0,
          flexShrink: 0,
        }}
      />
      <HomeCardBoxStyles>
        {slug ? (
          <RouterLink to={eventPath(slug, event.eventId)} style={{ textDecoration: 'none' }}>
            {title}
          </RouterLink>
        ) : (
          title
        )}
        <HomeCardTextStyles variant="h6">{formatEventTime(event.eventTime)}</HomeCardTextStyles>
        <HomeCardTextStyles variant="h6">{formatEventDate(event.eventDate)}</HomeCardTextStyles>
        {event.eventLink && (
          <HomeCardLinkStyles href={event.eventLink} target="_blank" rel="noopener noreferrer">
            {ticketLabel}
          </HomeCardLinkStyles>
        )}
      </HomeCardBoxStyles>
    </HomeEventCardRoot>
  );
}
