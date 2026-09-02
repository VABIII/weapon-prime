import { Typography } from '@mui/material';
import { Navigate, useOutletContext, useParams } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import { BoardPanel, PostComposer } from '../components/community/BoardPanel';
import { CommunityBoardLayout } from '../components/community/CommunityBoardLayout';
import { useEvents } from '../hooks/useCableQueries';
import { useCreateEventPost, useEventBoardPosts } from '../hooks/useBoardQueries';
import { cleanArtist, formatEventDate } from '../components/HomeEventCard';
import type { VenueOutletContext } from '../layouts/VenueLayout';
import { eventPath, pageTitle } from '../seo/siteConfig';
import { colors } from '../theme';

export function EventCommunityPage() {
  const { eventId: rawEventId } = useParams();
  const eventId = rawEventId ? Number.parseInt(rawEventId, 10) : NaN;
  const { venue, slug } = useOutletContext<VenueOutletContext>();
  const { data: events = [] } = useEvents();
  const event = events.find((e) => e.eventId === eventId);
  const { data, isLoading } = useEventBoardPosts(Number.isFinite(eventId) ? eventId : undefined);
  const createPost = useCreateEventPost(eventId);

  if (!Number.isFinite(eventId) || !event) {
    return <Navigate to={`/venues/${venue.slug}`} replace />;
  }

  const title = `Discussion: ${cleanArtist(event.eventArtist)} — ${formatEventDate(event.eventDate)}`;

  return (
    <CommunityBoardLayout title={title}>
      <PageSeo
        title={pageTitle(`Discussion: ${cleanArtist(event.eventArtist)}`)}
        noindex
        canonicalPath={`${eventPath(slug, eventId)}/community`}
      />
      <PostComposer
        isSubmitting={createPost.isPending}
        placeholder="Share something about this show or venue…"
        onSubmit={async (body, mediaIds) => {
          await createPost.mutateAsync({ body, mediaIds });
        }}
      />
      {isLoading ? (
        <Typography sx={{ color: colors.darkGrey }}>Loading discussion…</Typography>
      ) : (
        <BoardPanel posts={data?.items ?? []} />
      )}
    </CommunityBoardLayout>
  );
}
