import { Box, Badge, styled } from '@mui/material';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { useDmInbox } from '../hooks/useDmQueries';
import { colors } from '../theme';

const HeaderStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexGrow: 1,
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  width: '100%',
  minHeight: '8vh',
  fontSize: '1.5rem',
  backgroundColor: colors.nightMoon,
  position: 'sticky',
  top: 0,
  zIndex: theme.zIndex.appBar,
  boxSizing: 'border-box',
  paddingLeft: theme.spacing(1),
  paddingRight: theme.spacing(2),
  [theme.breakpoints.down('lg')]: {
    fontSize: '1.25rem',
  },
  [theme.breakpoints.down('md')]: {
    fontSize: '1.1rem',
    paddingRight: theme.spacing(1.5),
  },
  [theme.breakpoints.down('sm')]: {
    minHeight: '4vh',
    fontSize: '1rem',
    flexWrap: 'wrap',
    rowGap: theme.spacing(0.5),
  },
}));

const LogoBoxStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flex: '0 1 30%',
  minWidth: 0,
  cursor: 'pointer',
  [theme.breakpoints.down('md')]: {
    flex: '0 1 12%',
  },
  [theme.breakpoints.down('sm')]: {
    flex: '0 0 0',
    width: 0,
    overflow: 'hidden',
  },
}));

const LinkBoxStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flex: '1 1 auto',
  flexDirection: 'row',
  justifyContent: 'flex-end',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
  minWidth: 0,
  [theme.breakpoints.down('md')]: {
    gap: theme.spacing(0.25),
  },
}));

const LinkStyles = styled(Box)(({ theme }) => ({
  margin: '0 6px',
  whiteSpace: 'nowrap',
  flexShrink: 0,
  [theme.breakpoints.down('md')]: {
    margin: '0 3px',
  },
  [theme.breakpoints.down('sm')]: {
    margin: '0 2px',
    fontSize: '0.95rem',
  },
}));

const ExitButtonStyles = styled('button')(() => ({
  margin: 0,
  padding: 0,
  border: 'none',
  background: 'none',
  font: 'inherit',
  fontSize: 'inherit',
  color: 'white',
  cursor: 'pointer',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
}));

const navLinkStyle = ({
  isActive,
  isPending,
}: {
  isActive: boolean;
  isPending?: boolean;
}) => ({
  fontWeight: isActive ? 'bold' : '',
  color: isPending ? 'red' : 'white',
  textDecoration: 'none',
});

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'header-nav-link active' : 'header-nav-link';

export function HeaderBar() {
  const { t } = useTranslation('HeaderBar');
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { data: inbox } = useDmInbox();
  const unread = inbox?.totalUnreadCount ?? 0;

  return (
    <HeaderStyles>
      <LogoBoxStyles onClick={() => navigate('/')} aria-hidden />
      <LinkBoxStyles>
        <LinkStyles>
          <NavLink to="/" className={navLinkClassName} style={navLinkStyle}>
            {t('ShowsLink')}
          </NavLink>
        </LinkStyles>
        <LinkStyles>
          <NavLink to="/venues" className={navLinkClassName} style={navLinkStyle}>
            {t('VenueLink')}
          </NavLink>
        </LinkStyles>
        {isAuthenticated && (
          <LinkStyles>
            <NavLink to="/messages" className={navLinkClassName} style={navLinkStyle}>
              <Badge
                badgeContent={unread}
                color="error"
                sx={{ '& .MuiBadge-badge': { fontSize: '0.65rem' } }}
              >
                {t('MessagesLink')}
              </Badge>
            </NavLink>
          </LinkStyles>
        )}
        <LinkStyles>
          {isAuthenticated ? (
            <ExitButtonStyles type="button" onClick={() => void logout()}>
              {t('ExitLink')}
            </ExitButtonStyles>
          ) : (
            <NavLink to="/login" className={navLinkClassName} style={navLinkStyle}>
              {t('BackstageLink')}
            </NavLink>
          )}
        </LinkStyles>
      </LinkBoxStyles>
    </HeaderStyles>
  );
}
