import { Box } from '@mui/material';
import { avatarColor, participantInitials } from '../messages/messageHelpers';

type Props = {
  name: string;
  size?: number;
};

export function AuthorAvatar({ name, size = 32 }: Props) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        bgcolor: avatarColor(name),
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        fontSize: size <= 32 ? '0.75rem' : '0.85rem',
        flexShrink: 0,
      }}
    >
      {participantInitials(name)}
    </Box>
  );
}
