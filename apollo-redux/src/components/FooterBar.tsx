import { Box, Link, styled, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { colors } from '../theme';

const FooterStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexGrow: 1,
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  height: '12vh',
  fontSize: '2rem',
  color: colors.nightMoon,
  marginTop: theme.spacing(4),
  textAlign: 'center',
  bottom: 0,
}));

const FooterLinkStyles = styled(Link)(({ theme }) => ({
  padding: theme.spacing(2),
  color: colors.nightMoon,
  fontSize: '1.5rem',
  textDecoration: 'none',
  [theme.breakpoints.down('sm')]: {
    fontSize: '1rem',
    padding: theme.spacing(1),
  },
}));

const FooterRouterLinkStyles = styled(RouterLink)(({ theme }) => ({
  padding: theme.spacing(2),
  color: colors.nightMoon,
  fontSize: '1.5rem',
  textDecoration: 'none',
  [theme.breakpoints.down('sm')]: {
    fontSize: '1rem',
    padding: theme.spacing(1),
  },
}));

const CopyrightStyles = styled(Typography)(({ theme }) => ({
  fontSize: '1rem',
  color: 'gray',
  [theme.breakpoints.down('sm')]: {
    fontSize: '0.75rem',
  },
}));

export function FooterBar() {
  const { t } = useTranslation('HeaderBar');

  return (
    <FooterStyles>
      <Box>
        <FooterRouterLinkStyles to="/about">{t('AboutLink')}</FooterRouterLinkStyles>
        <FooterLinkStyles href="">Terms of Use</FooterLinkStyles>
        <FooterLinkStyles href="">Privacy Policy</FooterLinkStyles>
        <CopyrightStyles>© {new Date().getFullYear()} Chattanooga Live Music. All rights reserved.</CopyrightStyles>
      </Box>
    </FooterStyles>
  );
}
