import type {
  AuthTokenResponse,
  BoardPost,
  BoardPostsPage,
  CreateBoardPostPayload,
  PresignUploadResponse,
  DmInbox,
  DmMessagesPage,
  DmMessage,
  ConversationSummary,
  CreateDmMessagePayload,
} from './types';
import { loadAuth } from '../auth/authStorage';

const baseUrl = () => (import.meta.env.VITE_CABLE_BASE_URL || 'http://localhost:5265').replace(/\/$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cable API ${path} failed: ${res.status} ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function authHeaders(token?: string): HeadersInit {
  const accessToken = token ?? loadAuth()?.accessToken;
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

async function getJson<T>(path: string): Promise<T> {
  return requestJson<T>(path);
}

async function authJson<T>(path: string, init: RequestInit): Promise<T> {
  return requestJson<T>(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...init.headers,
    },
  });
}

export function fetchEvents(cityCode = 'CHAT') {
  const params = new URLSearchParams({ cityCode });
  return getJson<import('./types').CableEvent[]>(`/api/events?${params}`);
}

export function fetchVenues(cityCode = 'CHAT') {
  const params = new URLSearchParams({ cityCode });
  return getJson<import('./types').CableVenue[]>(`/api/venues?${params}`);
}

export function login(email: string, password: string) {
  return requestJson<AuthTokenResponse>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function logout(refreshToken: string) {
  return requestJson<void>('/api/auth/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
}

export function fetchVenueBoardPosts(venueGuid: string, page = 1, limit = 50) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return getJson<BoardPostsPage>(`/api/boards/venues/${venueGuid}/posts?${params}`);
}

export function fetchEventBoardPosts(eventId: number, page = 1, limit = 50) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return getJson<BoardPostsPage>(`/api/boards/events/${eventId}/posts?${params}`);
}

export function createVenueBoardPost(venueGuid: string, payload: CreateBoardPostPayload) {
  return authJson<BoardPost>(`/api/boards/venues/${venueGuid}/posts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createEventBoardPost(eventId: number, payload: CreateBoardPostPayload) {
  return authJson<BoardPost>(`/api/boards/events/${eventId}/posts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createBoardReply(postId: string, payload: CreateBoardPostPayload) {
  return authJson<BoardPost>(`/api/boards/posts/${postId}/replies`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function reportContent(targetType: string, targetId: string, reason?: string) {
  return authJson<{ reportId: string }>('/api/moderation/reports', {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId, reason }),
  });
}

export async function presignUpload(fileName: string, contentType: string) {
  return authJson<PresignUploadResponse>('/api/media/presign', {
    method: 'POST',
    body: JSON.stringify({ fileName, contentType }),
  });
}

export async function uploadToPresignedUrl(uploadUrl: string, file: File) {
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
}

export function fetchDmInbox() {
  return authJson<DmInbox>('/api/dm/conversations', { method: 'GET' });
}

export function createDmConversation(otherUserEmail: string) {
  return authJson<ConversationSummary>('/api/dm/conversations', {
    method: 'POST',
    body: JSON.stringify({ otherUserEmail }),
  });
}

export function fetchDmMessages(conversationId: string, page = 1, limit = 50) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return authJson<DmMessagesPage>(`/api/dm/conversations/${conversationId}/messages?${params}`, {
    method: 'GET',
  });
}

export function sendDmMessage(conversationId: string, payload: CreateDmMessagePayload) {
  return authJson<DmMessage>(`/api/dm/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function markDmConversationRead(conversationId: string) {
  return authJson<void>(`/api/dm/conversations/${conversationId}/read`, { method: 'PATCH' });
}
