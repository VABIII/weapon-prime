import { Typography } from '@mui/material';
import { Navigate, useOutletContext } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import { BoardPanel, PostComposer } from '../components/community/BoardPanel';
import { CommunityBoardLayout } from '../components/community/CommunityBoardLayout';
import { useCreateVenuePost, useVenueBoardPosts } from '../hooks/useBoardQueries';
import type { VenueOutletContext } from '../layouts/VenueLayout';
import { pageTitle, venuePath } from '../seo/siteConfig';
import { colors } from '../theme';

export function VenueCommunityPage() {
  const { venue, slug } = useOutletContext<VenueOutletContext>();
  const { data, isLoading } = useVenueBoardPosts(venue.venueGuid);
  const createPost = useCreateVenuePost(venue.venueGuid);

  if (!venue) return <Navigate to="/venues" replace />;

  return (
    <CommunityBoardLayout>
      <PageSeo
        title={pageTitle(`${venue.displayName} Community`)}
        noindex
        canonicalPath={`${venuePath(slug)}/community`}
      />
      <PostComposer
        isSubmitting={createPost.isPending}
        placeholder="Share something about this venue…"
        onSubmit={async (body, mediaIds) => {
          await createPost.mutateAsync({ body, mediaIds });
        }}
      />
      {isLoading ? (
        <Typography sx={{ color: colors.darkGrey }}>Loading community…</Typography>
      ) : (
        <BoardPanel posts={data?.items ?? []} />
      )}
    </CommunityBoardLayout>
  );
}
