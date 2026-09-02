export type CableEvent = {
  eventId: number;
  venueGuid: string;
  venueName: string;
  cityCode: string;
  eventArtist?: string;
  eventDate?: string;
  eventTime?: string;
  eventLink?: string;
  eventImgSrc?: string;
};

export type CableVenue = {
  venueGuid: string;
  venueName: string;
  cityCode: string;
  phone?: string;
  imageSrc?: string;
  imageAlt?: string;
};

export type AuthTokenResponse = {
  accessToken: string;
  refreshToken: string;
  expiresInMinutes: number;
  email: string;
  role: string;
};

export type BoardPostMedia = {
  mediaId: string;
  url: string;
  contentType: string;
};

export type BoardPost = {
  postId: string;
  boardId: string;
  parentPostId?: string | null;
  body: string;
  authorDisplayName: string;
  authorUserId: string;
  createdAt: string;
  updatedAt?: string | null;
  media: BoardPostMedia[];
};

export type BoardPostsPage = {
  items: BoardPost[];
  page: number;
  limit: number;
  totalCount: number;
};

export type CreateBoardPostPayload = {
  body: string;
  parentPostId?: string;
  mediaIds?: string[];
};

export type PresignUploadResponse = {
  mediaId: string;
  uploadUrl: string;
  objectKey: string;
  expiresInSeconds: number;
};

export type DmParticipant = {
  userId: string;
  displayName: string;
  email: string;
};

export type ConversationSummary = {
  conversationId: string;
  type: string;
  otherParticipant: DmParticipant;
  lastMessage?: {
    bodyPreview: string;
    createdAt: string;
    authorUserId: string;
  };
  unreadCount: number;
};

export type DmInbox = {
  conversations: ConversationSummary[];
  totalUnreadCount: number;
};

export type DmMessageMedia = {
  mediaId: string;
  url: string;
  contentType: string;
};

export type DmMessage = {
  messageId: string;
  conversationId: string;
  authorUserId: string;
  authorDisplayName: string;
  body: string;
  createdAt: string;
  media: DmMessageMedia[];
};

export type DmMessagesPage = {
  items: DmMessage[];
  page: number;
  limit: number;
  totalCount: number;
};

export type CreateDmMessagePayload = {
  body: string;
  mediaIds?: string[];
};
