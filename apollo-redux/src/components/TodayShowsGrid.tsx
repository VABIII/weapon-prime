import { Grid2 } from '@mui/material';
import type { CableEvent } from '../api/types';
import { EventShowCard } from './EventShowCard';
import { EventsGrid } from './venueComponents';

type Props = {
  shows: CableEvent[];
};

export function TodayShowsGrid({ shows }: Props) {
  return (
    <EventsGrid container spacing={2} sx={{ p: 4 }}>
      <EventsGrid container spacing={2} size={5}>
        {shows.map((event) => (
          <Grid2 key={event.eventId} size={12}>
            <EventShowCard event={event} />
          </Grid2>
        ))}
      </EventsGrid>
    </EventsGrid>
  );
}
