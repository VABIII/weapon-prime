import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createDmConversation,
  fetchDmInbox,
  fetchDmMessages,
  markDmConversationRead,
  sendDmMessage,
} from '../api/cableClient';
import type { CreateDmMessagePayload } from '../api/types';
import { useAuth } from '../auth/AuthContext';

const INBOX_POLL_MS = 45000;
const THREAD_POLL_MS = 5000;

export function useDmInbox() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['dm', 'inbox'],
    queryFn: fetchDmInbox,
    enabled: isAuthenticated,
    refetchInterval: INBOX_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useDmMessages(conversationId: string | undefined) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['dm', 'messages', conversationId],
    queryFn: () => fetchDmMessages(conversationId!),
    enabled: isAuthenticated && !!conversationId,
    refetchInterval: THREAD_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useCreateDmConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (otherUserEmail: string) => createDmConversation(otherUserEmail),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dm', 'inbox'] }),
  });
}

export function useSendDmMessage(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDmMessagePayload) => sendDmMessage(conversationId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dm', 'messages', conversationId] });
      qc.invalidateQueries({ queryKey: ['dm', 'inbox'] });
    },
  });
}

export function useMarkDmRead(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markDmConversationRead(conversationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dm', 'inbox'] }),
  });
}
