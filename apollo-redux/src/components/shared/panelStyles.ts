import { colors } from '../../theme';

/** Shared V2 split-panel / board surface tokens */
export const panelBorder = '#e0ddd6';

export const panelShadow = '0 4px 24px rgba(20, 54, 93, 0.1)';

export const cardShadow = '0 2px 12px rgba(20, 54, 93, 0.08)';

export const sidebarBg = '#fdfcfa';

export const rowHoverBg = '#f5f3ef';

export const replyBg = '#fdfcfa';

export const panelSx = {
  bgcolor: '#fff',
  borderRadius: 4,
  border: 1,
  borderColor: panelBorder,
  boxShadow: panelShadow,
  overflow: 'hidden',
} as const;

export const composeTopSx = {
  bgcolor: '#fff',
  borderRadius: 3,
  border: 1,
  borderColor: panelBorder,
  boxShadow: cardShadow,
  p: 2.5,
  mb: 2,
} as const;

export const postCardSx = {
  bgcolor: '#fff',
  borderRadius: 3,
  border: 1,
  borderColor: panelBorder,
  p: 2.5,
} as const;

export const replyPostSx = {
  ...postCardSx,
  ml: 3,
  bgcolor: replyBg,
} as const;

export const crispTextFieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#fff',
    '& fieldset': { borderColor: panelBorder },
    '&:hover fieldset': { borderColor: colors.deepBlue },
    '&.Mui-focused fieldset': { borderColor: colors.nightMoon, borderWidth: 1 },
  },
} as const;

export const mandarinButtonSx = {
  bgcolor: colors.mandarin,
  color: '#fff',
  fontWeight: 500,
  '&:hover': { bgcolor: '#c04f1f' },
  '&.Mui-disabled': { bgcolor: colors.darkGrey2, color: '#fff' },
} as const;

export const mutedCaptionSx = { color: colors.darkGrey2, fontSize: '0.75rem' } as const;

export const bodyTextSx = { color: '#444', fontSize: '0.9rem', lineHeight: 1.5 } as const;
