import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createEventBoardPost,
  createVenueBoardPost,
  fetchEventBoardPosts,
  fetchVenueBoardPosts,
  reportContent,
} from '../api/cableClient';
import type { CreateBoardPostPayload } from '../api/types';

const POLL_MS = 5000;

export function useVenueBoardPosts(venueGuid: string | undefined) {
  return useQuery({
    queryKey: ['board', 'venue', venueGuid],
    queryFn: () => fetchVenueBoardPosts(venueGuid!),
    enabled: !!venueGuid,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useEventBoardPosts(eventId: number | undefined) {
  return useQuery({
    queryKey: ['board', 'event', eventId],
    queryFn: () => fetchEventBoardPosts(eventId!),
    enabled: eventId != null,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCreateVenuePost(venueGuid: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBoardPostPayload) => createVenueBoardPost(venueGuid, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board', 'venue', venueGuid] }),
  });
}

export function useCreateEventPost(eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBoardPostPayload) => createEventBoardPost(eventId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['board', 'event', eventId] }),
  });
}

export function useReportPost() {
  return useMutation({
    mutationFn: ({ postId, reason }: { postId: string; reason?: string }) =>
      reportContent('post', postId, reason),
  });
}
