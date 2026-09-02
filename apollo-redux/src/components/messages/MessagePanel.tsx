import AttachFileIcon from '@mui/icons-material/AttachFile';
import { Box, Button, IconButton, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { presignUpload, uploadToPresignedUrl } from '../../api/cableClient';
import type { DmMessage } from '../../api/types';
import { colors } from '../../theme';
import { formatMessageTime } from './messageHelpers';
import { mandarinButtonSx, panelBorder, crispTextFieldSx } from '../shared/panelStyles';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];
const ALLOWED_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES];
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

type ComposerProps = {
  onSubmit: (body: string, mediaIds: string[]) => Promise<void>;
  isSubmitting?: boolean;
  variant?: 'default' | 'compact';
};

export function MessageComposer({ onSubmit, isSubmitting, variant = 'default' }: ComposerProps) {
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setUploading(true);
    try {
      const mediaIds: string[] = [];
      for (const file of files) {
        if (!ALLOWED_TYPES.includes(file.type)) {
          throw new Error('Allowed: JPEG, PNG, WebP, MP4, WebM.');
        }
        const max = VIDEO_TYPES.includes(file.type) ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
        if (file.size > max) {
          throw new Error(`File too large: ${file.name}`);
        }
        const presign = await presignUpload(file.name, file.type);
        await uploadToPresignedUrl(presign.uploadUrl, file);
        mediaIds.push(presign.mediaId);
      }
      await onSubmit(body.trim(), mediaIds);
      setBody('');
      setFiles([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send.');
    } finally {
      setUploading(false);
    }
  };

  const disabled = uploading || isSubmitting || (!body.trim() && files.length === 0);
  const sending = uploading || isSubmitting;

  if (variant === 'compact') {
    return (
      <Box sx={{ borderTop: 1, borderColor: panelBorder, bgcolor: '#fff', p: 1.5 }}>
        {error && (
          <Typography color="error" variant="body2" sx={{ mb: 1, px: 0.5 }}>
            {error}
          </Typography>
        )}
        {files.length > 0 && (
          <Typography variant="caption" sx={{ display: 'block', mb: 0.5, px: 0.5, color: colors.darkGrey2 }}>
            {files.map((f) => f.name).join(', ')}
          </Typography>
        )}
        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton component="label" size="small" aria-label="Attach photo or video" sx={{ color: colors.deepBlue }}>
            <AttachFileIcon fontSize="small" />
            <input
              hidden
              type="file"
              accept={ALLOWED_TYPES.join(',')}
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
          </IconButton>
          <TextField
            placeholder="Write a message…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            fullWidth
            size="small"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!disabled) void handleSubmit();
              }
            }}
            sx={{
              ...crispTextFieldSx,
              '& .MuiOutlinedInput-root': {
                ...crispTextFieldSx['& .MuiOutlinedInput-root'],
                borderRadius: 24,
              },
            }}
          />
          <Button
            variant="contained"
            disabled={disabled}
            onClick={() => void handleSubmit()}
            sx={{
              ...mandarinButtonSx,
              borderRadius: 24,
              px: 2.5,
              whiteSpace: 'nowrap',
            }}
          >
            {sending ? '…' : 'Send'}
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2, mt: 2, bgcolor: '#fff', borderRadius: 2, border: 1, borderColor: 'divider' }}>
      <Stack spacing={2}>
        <TextField
          multiline
          minRows={2}
          placeholder="Write a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          fullWidth
        />
        <Button variant="outlined" component="label" size="small">
          Attach photo or video
          <input
            hidden
            type="file"
            accept={ALLOWED_TYPES.join(',')}
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </Button>
        {files.length > 0 && (
          <Typography variant="body2" color="text.secondary">
            {files.map((f) => f.name).join(', ')}
          </Typography>
        )}
        {error && (
          <Typography color="error" variant="body2">
            {error}
          </Typography>
        )}
        <Button
          variant="contained"
          disabled={disabled}
          onClick={() => void handleSubmit()}
          sx={{ alignSelf: 'flex-start', bgcolor: colors.mandarin }}
        >
          {sending ? 'Sending…' : 'Send'}
        </Button>
      </Stack>
    </Box>
  );
}

type ThreadProps = {
  messages: DmMessage[];
  otherParticipantUserId?: string;
  variant?: 'default' | 'bubbles';
};

export function MessageThread({ messages, otherParticipantUserId, variant = 'default' }: ThreadProps) {
  if (messages.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
        No messages yet. Say hello!
      </Typography>
    );
  }

  if (variant === 'bubbles') {
    return (
      <Stack spacing={1.5} sx={{ py: 1 }}>
        {messages.map((msg) => {
          const isMine = otherParticipantUserId
            ? msg.authorUserId !== otherParticipantUserId
            : false;
          return (
            <Box
              key={msg.messageId}
              sx={{
                alignSelf: isMine ? 'flex-end' : 'flex-start',
                maxWidth: '70%',
              }}
            >
              <Box
                sx={{
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  borderBottomLeftRadius: isMine ? 2 : 0.5,
                  borderBottomRightRadius: isMine ? 0.5 : 2,
                  bgcolor: isMine ? colors.nightMoon : '#fff',
                  color: isMine ? '#fff' : 'text.primary',
                  border: isMine ? 'none' : 1,
                  borderColor: panelBorder,
                }}
              >
                {msg.body && (
                  <Typography sx={{ whiteSpace: 'pre-wrap', fontSize: '0.875rem', lineHeight: 1.45 }}>
                    {msg.body}
                  </Typography>
                )}
                {msg.media.map((m) =>
                  m.contentType.startsWith('image/') ? (
                    <Box
                      key={m.mediaId}
                      component="img"
                      src={m.url}
                      alt=""
                      sx={{ mt: msg.body ? 1 : 0, maxWidth: '100%', borderRadius: 1, display: 'block' }}
                    />
                  ) : m.contentType.startsWith('video/') ? (
                    <Box
                      key={m.mediaId}
                      component="video"
                      src={m.url}
                      controls
                      sx={{ mt: msg.body ? 1 : 0, maxWidth: '100%', borderRadius: 1, display: 'block' }}
                    />
                  ) : null,
                )}
                <Typography
                  component="time"
                  variant="caption"
                  sx={{
                    display: 'block',
                    mt: 0.5,
                    fontSize: '0.65rem',
                    opacity: 0.7,
                  }}
                >
                  {formatMessageTime(msg.createdAt)}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Stack>
    );
  }

  return (
    <Stack spacing={1.5} sx={{ py: 2 }}>
      {messages.map((msg) => (
        <Box
          key={msg.messageId}
          sx={{
            alignSelf: 'flex-start',
            maxWidth: '85%',
            bgcolor: 'grey.100',
            borderRadius: 2,
            p: 1.5,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            {msg.authorDisplayName} · {new Date(msg.createdAt).toLocaleString()}
          </Typography>
          {msg.body && (
            <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
              {msg.body}
            </Typography>
          )}
          {msg.media.map((m) =>
            m.contentType.startsWith('image/') ? (
              <Box
                key={m.mediaId}
                component="img"
                src={m.url}
                alt=""
                sx={{ mt: 1, maxWidth: '100%', borderRadius: 1 }}
              />
            ) : m.contentType.startsWith('video/') ? (
              <Box
                key={m.mediaId}
                component="video"
                src={m.url}
                controls
                sx={{ mt: 1, maxWidth: '100%', borderRadius: 1 }}
              />
            ) : null,
          )}
        </Box>
      ))}
    </Stack>
  );
}
