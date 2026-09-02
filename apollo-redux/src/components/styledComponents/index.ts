import { Box, Card, Container, Link, styled, Typography } from '@mui/material';
import { colors } from '../../theme';

const shouldForwardHover = {
  shouldForwardProp: (prop: PropertyKey) => prop !== 'hoverShadow',
};

type HoverShadowProps = { hoverShadow?: number };

export const HomeStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  minWidth: '100vw',
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    justifyContent: 'flex-start',
  },
}));

export const LogoStyles = styled('img')(({ theme }) => ({
  display: 'block',
  width: '100%',
  maxHeight: '100vh',
  objectFit: 'cover',
  alignSelf: 'center',
  [theme.breakpoints.down('sm')]: {
    maxHeight: 'none',
  },
}));

export const HomeContentContainer = styled(Container)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  paddingBottom: theme.spacing(4),
}));

export const TodayTitleStyles = styled(Typography)(({ theme }) => ({
  color: colors.nightMoon,
  fontWeight: 500,
  textAlign: 'center',
  paddingTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    textAlign: 'left',
    paddingTop: theme.spacing(2),
    paddingBottom: 0,
  },
}));

export const NoShowsBoxStyles = styled(Box)(({ theme }) => ({
  padding: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    padding: 0,
  },
}));

export const NoShowsBanner = styled(Box)(({ theme }) => ({
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-start',
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(4),
}));

export const NoShowTitleStyles = styled(Typography)(({ theme }) => ({
  color: colors.nightMoon,
  fontWeight: 500,
  paddingLeft: theme.spacing(4),
  paddingRight: theme.spacing(4),
  paddingTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    textAlign: 'left',
    paddingTop: theme.spacing(2),
    paddingBottom: 0,
  },
}));

export const NoShowSubTitleStyles = styled(Typography)(({ theme }) => ({
  color: colors.darkGrey2,
  fontSize: '2.25rem',
  paddingLeft: theme.spacing(4),
  paddingRight: theme.spacing(4),
  paddingTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    paddingBottom: 0,
    fontSize: '1.25rem',
  },
}));

export const VenueContainerStyles = styled(Container)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  alignItems: 'center',
  [theme.breakpoints.down('sm')]: {
    justifyContent: 'flex-start',
  },
}));

export const VenueListStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  [theme.breakpoints.down('sm')]: {
    justifyContent: 'center',
  },
}));

export const VenueCard = styled(Card, shouldForwardHover)<HoverShadowProps>(({ theme, hoverShadow = 1 }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  width: '100%',
  maxWidth: 960,
  borderRadius: theme.spacing(3),
  margin: theme.spacing(4),
  boxShadow: theme.shadows[3],
  cursor: 'pointer',
  [theme.breakpoints.down('sm')]: {
    maxWidth: '100%',
    justifyContent: 'center',
    margin: 0,
    marginTop: theme.spacing(4),
  },
  ':hover': {
    boxShadow: theme.shadows[hoverShadow as number],
  },
}));

export const VenueCardImgStyles = styled('img')(({ theme }) => ({
  maxWidth: '33%',
  borderRadius: 10,
  margin: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    maxWidth: '40%',
  },
}));

export const VenueCardTextStyles = styled(Typography)(({ theme }) => ({
  color: colors.darkGrey2,
  fontSize: '3.5rem',
  padding: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    paddingBottom: theme.spacing(2),
    fontSize: '1.5rem',
  },
}));

export const VenuesTitleStyles = styled(Typography)(({ theme }) => ({
  color: colors.nightMoon,
  fontWeight: 500,
  paddingLeft: theme.spacing(4),
  paddingRight: theme.spacing(4),
  paddingTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    textAlign: 'left',
    paddingBottom: 0,
  },
}));

export const HomeCardBoxStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  maxWidth: '60%',
  margin: theme.spacing(2),
  paddingLeft: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    paddingBottom: 0,
    width: '100%',
    justifyContent: 'flex-start',
    margin: 0,
  },
}));

export const HomeCardTitleStyles = styled(Typography)(() => ({
  color: colors.mandarin,
  fontSize: '2.5rem',
  fontWeight: 500,
}));

export const HomeCardTextStyles = styled(Typography)(({ theme }) => ({
  color: colors.darkGrey2,
  fontSize: '2rem',
  [theme.breakpoints.down('sm')]: {
    paddingBottom: 0,
    fontSize: '1.75rem',
  },
}));

export const HomeCardLinkStyles = styled(Link)(({ theme }) => ({
  textDecoration: 'none',
  color: theme.palette.text.secondary,
  fontSize: '1.5rem',
  fontWeight: 500,
}));

export const HomeEventCardRoot = styled(Card, shouldForwardHover)<HoverShadowProps>(({ theme, hoverShadow = 1 }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignSelf: 'center',
  width: 'fit-content',
  maxWidth: '100%',
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius,
  margin: theme.spacing(4),
  boxShadow: theme.shadows[3],
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    marginLeft: theme.spacing(1),
    marginRight: theme.spacing(1),
  },
  ':hover': {
    boxShadow: theme.shadows[hoverShadow as number],
  },
}));
