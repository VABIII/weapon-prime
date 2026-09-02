import type { CableEvent } from '../api/types';
import { EventShowCard } from './EventShowCard';

type Props = {
  event: CableEvent;
  ticketLabel: string;
};

export function HomeUpcomingCard({ event, ticketLabel }: Props) {
  return <EventShowCard event={event} ticketLabel={ticketLabel} />;
}
