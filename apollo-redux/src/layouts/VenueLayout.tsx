import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { VENUE_BY_SLUG, resolveVenueSlug } from '../constants/venueMeta';
import {
  VenueSubNavLinkStyles,
  VenueSubNavStyles,
  VenueTitleContainerStyles,
  VenueTitleStyles,
} from '../components/venueComponents';

export function VenueLayout() {
  const { slug: rawSlug } = useParams();
  const slug = resolveVenueSlug(rawSlug);
  const venue = slug ? VENUE_BY_SLUG[slug] : undefined;
  const location = useLocation();

  if (!venue || !slug) return <Navigate to="/venues" replace />;

  const showsPath = `/venues/${slug}`;
  const communityPath = `/venues/${slug}/community`;
  const onCommunity = location.pathname.includes('/community');

  return (
    <>
      <VenueTitleContainerStyles>
        <VenueTitleStyles variant="h2">{venue.displayName}</VenueTitleStyles>
        <VenueSubNavStyles>
          <VenueSubNavLinkStyles
            to={showsPath}
            end
            className={({ isActive }) => (isActive && !onCommunity ? 'active' : undefined)}
          >
            Shows
          </VenueSubNavLinkStyles>
          <VenueSubNavLinkStyles
            to={communityPath}
            className={({ isActive }) => (isActive ? 'active' : undefined)}
          >
            Community
          </VenueSubNavLinkStyles>
        </VenueSubNavStyles>
      </VenueTitleContainerStyles>
      <Outlet context={{ venue, slug }} />
    </>
  );
}

export type VenueOutletContext = {
  venue: (typeof VENUE_BY_SLUG)[string];
  slug: string;
};
