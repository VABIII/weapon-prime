import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useState } from 'react';
import type { BoardPost } from '../../api/types';
import { presignUpload, uploadToPresignedUrl } from '../../api/cableClient';
import { useAuth } from '../../auth/AuthContext';
import { AuthorAvatar } from '../shared/AuthorAvatar';
import {
  bodyTextSx,
  composeTopSx,
  mandarinButtonSx,
  mutedCaptionSx,
  panelBorder,
  postCardSx,
  replyPostSx,
  crispTextFieldSx,
} from '../shared/panelStyles';
import { colors } from '../../theme';
import { ReportButton } from './ReportButton';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

type ComposerProps = {
  onSubmit: (body: string, mediaIds: string[]) => Promise<void>;
  isSubmitting?: boolean;
  placeholder?: string;
};

export function PostComposer({
  onSubmit,
  isSubmitting,
  placeholder = 'Share something about this show or venue…',
}: ComposerProps) {
  const { isAuthenticated } = useAuth();
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!isAuthenticated) {
    return (
      <Box sx={composeTopSx}>
        <Typography sx={bodyTextSx}>
          <RouterLink to="/login" style={{ color: colors.deepBlue }}>
            Sign in
          </RouterLink>{' '}
          to post or share photos.
        </Typography>
      </Box>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    setUploading(true);
    try {
      const mediaIds: string[] = [];
      for (const file of files) {
        if (!IMAGE_TYPES.includes(file.type)) throw new Error('Only JPEG, PNG, and WebP images are allowed.');
        if (file.size > MAX_IMAGE_BYTES) throw new Error('Images must be 15 MB or smaller.');
        const presign = await presignUpload(file.name, file.type);
        await uploadToPresignedUrl(presign.uploadUrl, file);
        mediaIds.push(presign.mediaId);
      }
      await onSubmit(body.trim(), mediaIds);
      setBody('');
      setFiles([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to post.');
    } finally {
      setUploading(false);
    }
  };

  const disabled = uploading || isSubmitting || (!body.trim() && files.length === 0);
  const posting = uploading || isSubmitting;

  return (
    <Box sx={composeTopSx}>
      <TextField
        multiline
        minRows={3}
        placeholder={placeholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        fullWidth
        sx={crispTextFieldSx}
      />
      {files.length > 0 && (
        <Typography variant="body2" sx={{ ...mutedCaptionSx, mt: 1 }}>
          {files.length} file(s) selected
        </Typography>
      )}
      {error && (
        <Typography color="error" variant="body2" sx={{ mt: 1 }}>
          {error}
        </Typography>
      )}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5 }}>
        <Button variant="text" component="label" sx={{ color: colors.deepBlue, textTransform: 'none', p: 0 }}>
          + Add photos
          <input
            hidden
            type="file"
            accept={IMAGE_TYPES.join(',')}
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </Button>
        <Button
          variant="contained"
          disabled={disabled}
          onClick={() => void handleSubmit()}
          sx={{ ...mandarinButtonSx, px: 2.5 }}
        >
          {posting ? 'Posting…' : 'Post'}
        </Button>
      </Stack>
    </Box>
  );
}

type ListProps = {
  posts: BoardPost[];
};

export function BoardPanel({ posts }: ListProps) {
  const topLevel = posts.filter((p) => !p.parentPostId);
  const repliesByParent = posts.reduce<Record<string, BoardPost[]>>((acc, p) => {
    if (!p.parentPostId) return acc;
    acc[p.parentPostId] = acc[p.parentPostId] ?? [];
    acc[p.parentPostId].push(p);
    return acc;
  }, {});

  if (topLevel.length === 0) {
    return (
      <Typography sx={{ ...bodyTextSx, color: colors.darkGrey, py: 2, textAlign: 'center' }}>
        No posts yet. Be the first to start the conversation.
      </Typography>
    );
  }

  return (
    <Stack spacing={1.25}>
      {topLevel.map((post) => (
        <Box key={post.postId}>
          <PostCard post={post} />
          {(repliesByParent[post.postId] ?? []).map((reply) => (
            <Box key={reply.postId} sx={{ mt: 1 }}>
              <PostCard post={reply} isReply />
            </Box>
          ))}
        </Box>
      ))}
    </Stack>
  );
}

function PostCard({ post, isReply = false }: { post: BoardPost; isReply?: boolean }) {
  return (
    <Box sx={isReply ? replyPostSx : postCardSx}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <AuthorAvatar name={post.authorDisplayName} />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, color: colors.nightMoon }}>
              {post.authorDisplayName}
            </Typography>
            <Typography sx={mutedCaptionSx}>
              {new Date(post.createdAt).toLocaleString()}
            </Typography>
          </Box>
        </Stack>
        <ReportButton postId={post.postId} />
      </Stack>
      {post.body && (
        <Typography sx={{ ...bodyTextSx, mt: 1, whiteSpace: 'pre-wrap' }}>
          {post.body}
        </Typography>
      )}
      {post.media.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
          {post.media.map((m) =>
            m.contentType.startsWith('image/') ? (
              <Box
                key={m.mediaId}
                component="img"
                src={m.url}
                alt=""
                sx={{ maxWidth: 240, maxHeight: 240, borderRadius: 1, border: 1, borderColor: panelBorder }}
              />
            ) : null,
          )}
        </Stack>
      )}
    </Box>
  );
}
