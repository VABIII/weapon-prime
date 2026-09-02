import { Box, Grid2 } from '@mui/material';
import type { CableEvent } from '../api/types';
import type { VenueMeta } from '../constants/venueMeta';
import { EventShowCard } from './EventShowCard';
import {
  AddressLinkStyles,
  EventCard,
  EventDetailsStyles,
  EventLinkStyles,
  VenueAddressStyles,
  VenueContainerStyles,
  VenueLogoStyles,
} from './venueComponents';

type Props = {
  venue: VenueMeta;
  slug: string;
  events: CableEvent[];
};

const venueInfoCardSx = {
  width: '100%',
  maxWidth: 960,
  boxSizing: 'border-box',
} as const;

export function VenueShowsPanel({ venue, slug, events }: Props) {
  return (
    <VenueContainerStyles>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          py: 4,
        }}
      >
        <EventCard hoverShadow={10} sx={venueInfoCardSx}>
          <VenueLogoStyles
            src={venue.heroImgUrl}
            alt=""
            style={{ maxHeight: 320, objectFit: 'cover', width: '100%' }}
          />
          <EventDetailsStyles container spacing={2}>
            <Grid2 size={12}>
              <EventLinkStyles href={venue.venueUrl} target="_blank" rel="noopener noreferrer">
                {venue.venueLinkTitle}
              </EventLinkStyles>
            </Grid2>
            <Grid2 size={6}>
              <VenueAddressStyles variant="h6">{venue.phoneNumber}</VenueAddressStyles>
            </Grid2>
            <Grid2 size={12}>
              <AddressLinkStyles href={venue.dirUrl} target="_blank" rel="noopener noreferrer">
                <VenueAddressStyles variant="h6">{venue.address1}</VenueAddressStyles>
                <VenueAddressStyles variant="h6">{venue.address2}</VenueAddressStyles>
              </AddressLinkStyles>
            </Grid2>
          </EventDetailsStyles>
        </EventCard>
        {events.map((event) => (
          <EventShowCard key={event.eventId} event={event} slug={slug} />
        ))}
      </Box>
    </VenueContainerStyles>
  );
}
