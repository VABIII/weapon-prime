import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  Box,
  Button,
  Container,
  IconButton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import { MessageComposer, MessageThread } from '../components/messages/MessagePanel';
import { AuthorAvatar } from '../components/shared/AuthorAvatar';
import {
  crispTextFieldSx,
  mandarinButtonSx,
  mutedCaptionSx,
  panelSx,
  rowHoverBg,
  sidebarBg,
} from '../components/shared/panelStyles';
import {
  useCreateDmConversation,
  useDmInbox,
  useDmMessages,
  useMarkDmRead,
  useSendDmMessage,
} from '../hooks/useDmQueries';
import { pageTitle } from '../seo/siteConfig';
import { colors } from '../theme';

export function MessagesPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { data: inbox, isLoading: inboxLoading } = useDmInbox();
  const createConversation = useCreateDmConversation();
  const [email, setEmail] = useState('demo2@chattlivemusic.local');
  const [error, setError] = useState<string | null>(null);

  const selected = inbox?.conversations.find((c) => c.conversationId === conversationId);
  const { data: messagesPage, isLoading: messagesLoading } = useDmMessages(conversationId);
  const sendMessage = useSendDmMessage(conversationId ?? '');
  const markRead = useMarkDmRead(conversationId ?? '');

  useEffect(() => {
    if (conversationId) {
      void markRead.mutate();
    }
  }, [conversationId]);

  const startConversation = async () => {
    setError(null);
    try {
      const conv = await createConversation.mutateAsync(email.trim());
      navigate(`/messages/${conv.conversationId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start conversation.');
    }
  };

  const showSidebar = isDesktop || !conversationId;
  const showThread = isDesktop || Boolean(conversationId);
  const canonicalPath = conversationId ? `/messages/${conversationId}` : '/messages';

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 1, md: 3 }, bgcolor: colors.offWhite }}>
      <PageSeo title={pageTitle('Messages')} noindex canonicalPath={canonicalPath} />

      <Box
        sx={{
          ...panelSx,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '320px 1fr' },
          minHeight: { md: 520 },
        }}
      >
        {showSidebar && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              borderRight: { md: 1 },
              borderColor: 'divider',
              bgcolor: sidebarBg,
              minHeight: { xs: 420, md: 'auto' },
            }}
          >
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ color: colors.mandarin, fontWeight: 500, mb: 1.5 }}>
                Messages
              </Typography>
              <Stack direction="row" spacing={0.75}>
                <TextField
                  placeholder="Email to message"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  size="small"
                  fullWidth
                  sx={crispTextFieldSx}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void startConversation();
                  }}
                />
                <Button
                  variant="contained"
                  onClick={() => void startConversation()}
                  disabled={createConversation.isPending}
                  aria-label="Start new conversation"
                  sx={{
                    ...mandarinButtonSx,
                    minWidth: 40,
                    width: 40,
                    px: 0,
                  }}
                >
                  +
                </Button>
              </Stack>
              {error && (
                <Typography color="error" variant="body2" sx={{ mt: 1 }}>
                  {error}
                </Typography>
              )}
            </Box>

            <Box sx={{ flex: 1, overflowY: 'auto' }}>
              {inboxLoading ? (
                <Typography sx={{ p: 2, color: colors.darkGrey }}>Loading inbox…</Typography>
              ) : (inbox?.conversations.length ?? 0) === 0 ? (
                <Typography sx={{ p: 2, color: colors.darkGrey }}>
                  No conversations yet. Start one above.
                </Typography>
              ) : (
                inbox!.conversations.map((c) => {
                  const active = c.conversationId === conversationId;
                  return (
                    <Box
                      key={c.conversationId}
                      component={RouterLink}
                      to={`/messages/${c.conversationId}`}
                      sx={{
                        display: 'flex',
                        gap: 1.5,
                        alignItems: 'center',
                        px: 2,
                        py: 1.25,
                        textDecoration: 'none',
                        color: 'inherit',
                        borderBottom: 1,
                        borderColor: 'divider',
                        bgcolor: active ? '#fff' : 'transparent',
                        borderLeft: active ? `3px solid ${colors.mandarin}` : '3px solid transparent',
                        '&:hover': { bgcolor: active ? '#fff' : rowHoverBg },
                      }}
                    >
                      <AuthorAvatar name={c.otherParticipant.displayName} size={40} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600} sx={{ color: colors.nightMoon }} noWrap>
                          {c.otherParticipant.displayName}
                        </Typography>
                        <Typography sx={{ ...mutedCaptionSx, display: 'block' }} noWrap>
                          {c.lastMessage?.bodyPreview ?? 'No messages yet'}
                        </Typography>
                      </Box>
                      {c.unreadCount > 0 && (
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: colors.midnightSun,
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </Box>
                  );
                })
              )}
            </Box>
          </Box>
        )}

        {showThread && (
          <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: { xs: 420, md: 'auto' }, bgcolor: '#fff' }}>
            {conversationId && selected ? (
              <>
                <Box
                  sx={{
                    px: 2,
                    py: 1.25,
                    borderBottom: 1,
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    bgcolor: '#fff',
                  }}
                >
                  {!isDesktop && (
                    <IconButton
                      component={RouterLink}
                      to="/messages"
                      size="small"
                      aria-label="Back to inbox"
                      sx={{ color: colors.nightMoon }}
                    >
                      <ArrowBackIcon />
                    </IconButton>
                  )}
                  <Typography fontWeight={600} sx={{ color: colors.nightMoon }}>
                    {selected.otherParticipant.displayName}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    overflowY: 'auto',
                    px: 2,
                    py: 1.5,
                    bgcolor: colors.offWhite,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {messagesLoading ? (
                    <Typography sx={{ color: colors.darkGrey }}>Loading messages…</Typography>
                  ) : (
                    <MessageThread
                      messages={messagesPage?.items ?? []}
                      otherParticipantUserId={selected.otherParticipant.userId}
                      variant="bubbles"
                    />
                  )}
                </Box>
                <MessageComposer
                  variant="compact"
                  isSubmitting={sendMessage.isPending}
                  onSubmit={async (body, mediaIds) => {
                    await sendMessage.mutateAsync({ body, mediaIds });
                  }}
                />
              </>
            ) : (
              <Box
                sx={{
                  flex: 1,
                  display: { xs: 'none', md: 'flex' },
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: colors.offWhite,
                  p: 3,
                }}
              >
                <Typography sx={{ color: colors.darkGrey, textAlign: 'center' }}>
                  Select a conversation or start a new message
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Container>
  );
}
