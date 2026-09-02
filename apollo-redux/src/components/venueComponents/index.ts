import { Box, Card, Container, Grid2, Link, styled, Typography } from '@mui/material';
import { NavLink } from 'react-router-dom';
import { colors } from '../../theme';

const shouldForwardHover = {
  shouldForwardProp: (prop: PropertyKey) => prop !== 'hoverShadow',
};

type HoverShadowProps = { hoverShadow?: number };

export const VenueContainerStyles = styled(Container)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  flexGrow: 1,
  alignItems: 'center',
  [theme.breakpoints.down('sm')]: {
    justifyContent: 'flex-start',
  },
}));

export const EventCard = styled(Card, shouldForwardHover)<HoverShadowProps>(({ theme, hoverShadow = 1 }) => ({
  display: 'flex',
  flexDirection: 'column',
  padding: theme.spacing(3),
  borderRadius: theme.shape.borderRadius,
  margin: theme.spacing(4),
  boxShadow: theme.shadows[3],
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    justifyContent: 'flex-start',
    marginLeft: theme.spacing(1),
    marginRight: theme.spacing(1),
  },
  ':hover': {
    boxShadow: theme.shadows[hoverShadow as number],
  },
}));

export const EventsGrid = styled(Grid2)(({ theme }) => ({
  display: 'flex',
  flexGrow: 1,
  alignItems: 'flex-start',
  justifyContent: 'space-around',
  flexWrap: 'wrap',
  flexDirection: 'row',
  padding: theme.spacing(4),
  width: '100%',
}));

export const TitleStyles = styled(Typography)(() => ({
  color: colors.mandarin,
  fontSize: '2.5rem',
  fontWeight: 500,
}));

export const EventImgStyles = styled(Box)(({ theme }) => ({
  maxWidth: '100%',
  borderRadius: 10,
  marginBottom: theme.spacing(2),
}));

export const EventTextStyles = styled(Typography)(({ theme }) => ({
  color: colors.darkGrey2,
  fontSize: '2.25rem',
  [theme.breakpoints.down('sm')]: {
    paddingBottom: 0,
    fontSize: '1rem',
  },
}));

export const EventLinkStyles = styled(Link)(({ theme }) => ({
  textDecoration: 'none',
  color: theme.palette.text.secondary,
  fontSize: '2rem',
  fontWeight: 'bold',
  [theme.breakpoints.down('sm')]: {
    fontSize: '1.25rem',
    fontWeight: 'bold',
  },
}));

export const EventDetailsStyles = styled(Grid2)(({ theme }) => ({
  display: 'block',
  marginTop: theme.spacing(1),
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    marginTop: 0,
  },
}));

export const EventDateStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  width: '37%',
  justifyContent: 'space-between',
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    width: '100%',
  },
}));

export const VenueLogoStyles = styled('img')(({ theme }) => ({
  maxWidth: '100%',
  borderRadius: theme.spacing(2),
  margin: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    margin: 0,
    marginBottom: theme.spacing(1),
    borderRadius: theme.spacing(1),
  },
}));

export const VenueTitleContainerStyles = styled(Container)(({ theme }) => ({
  paddingTop: theme.spacing(3),
  marginTop: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    margin: 0,
    padding: 0,
    paddingTop: theme.spacing(3),
  },
}));

export const VenueTitleStyles = styled(Typography)(({ theme }) => ({
  color: theme.palette.custom.dark,
  fontWeight: 'bold',
  marginLeft: theme.spacing(4),
}));

export const VenueAddressStyles = styled(Typography)(({ theme }) => ({
  color: colors.darkGrey2,
  fontSize: '1.5rem',
  [theme.breakpoints.down('sm')]: {
    paddingBottom: 0,
    fontSize: '1rem',
  },
}));

export const AddressLinkStyles = styled(Link)(() => ({
  textDecoration: 'none',
}));

export const VenueSubNavStyles = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(3),
  marginLeft: theme.spacing(4),
  marginBottom: theme.spacing(2),
  fontSize: '1.25rem',
}));

export const VenueSubNavLinkStyles = styled(NavLink)(({ theme }) => ({
  color: colors.nightMoon,
  textDecoration: 'none',
  fontWeight: 500,
  '&.active': {
    fontWeight: 700,
    textDecoration: 'underline',
  },
  [theme.breakpoints.down('sm')]: {
    fontSize: '1rem',
  },
}));
