import { Box, Container, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { colors } from '../../theme';

type Props = {
  title?: string;
  children: ReactNode;
};

/** V2 max-width wrapper for venue/event community boards */
export function CommunityBoardLayout({ title, children }: Props) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 }, px: { xs: 2, md: 3 } }}>
      {title && (
        <Typography
          variant="h6"
          sx={{ color: colors.nightMoon, fontWeight: 500, mb: 2 }}
        >
          {title}
        </Typography>
      )}
      <Box>{children}</Box>
    </Container>
  );
}
