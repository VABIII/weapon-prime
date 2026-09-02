import { useQuery } from '@tanstack/react-query';
import { fetchEvents, fetchVenues } from '../api/cableClient';

export function useEvents(cityCode = 'CHAT') {
  return useQuery({
    queryKey: ['events', cityCode],
    queryFn: () => fetchEvents(cityCode),
  });
}

export function useVenues(cityCode = 'CHAT') {
  return useQuery({
    queryKey: ['venues', cityCode],
    queryFn: () => fetchVenues(cityCode),
  });
}
