import { Container, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PageSeo } from '../components/PageSeo';
import { useEvents } from '../hooks/useCableQueries';
import { HomeUpcomingCard } from '../components/HomeUpcomingCard';
import { NoShows } from '../components/NoShows';
import { TodayShowsGrid } from '../components/TodayShowsGrid';
import {
  HomeContentContainer,
  HomeStyles,
  LogoStyles,
  NoShowsBoxStyles,
  TodayTitleStyles,
} from '../components/styledComponents';
import { buildWebSiteJsonLd } from '../seo/jsonLd';
import { absoluteUrl, CITY_NAME, DEFAULT_DESCRIPTION, pageTitle } from '../seo/siteConfig';
import { isTodayEventDate } from '../seo/eventDates';
import type { CableEvent } from '../api/types';

function sortByDate(events: CableEvent[]) {
  return [...events].sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? ''));
}

export function HomePage() {
  const { t } = useTranslation('Home');
  const { data: events = [], isLoading, error } = useEvents();

  const sorted = sortByDate(events);
  const todays = sorted.filter((e) => isTodayEventDate(e.eventDate));
  const upcoming = sorted.filter((e) => !isTodayEventDate(e.eventDate)).slice(0, 3);

  return (
    <HomeStyles>
      <PageSeo
        title={pageTitle(`Live Music in ${CITY_NAME}`)}
        description={DEFAULT_DESCRIPTION}
        canonicalPath="/"
        jsonLd={buildWebSiteJsonLd(absoluteUrl('/'))}
      />
      <LogoStyles src="/clm_logo_w_bg.png" alt="Chattanooga Live Music" />
      <NoShowsBoxStyles>
        <Container>
          {todays.length > 0 ? (
            <TodayTitleStyles variant="h2">{t('HomeTitle')}</TodayTitleStyles>
          ) : (
            <NoShows />
          )}
        </Container>
      </NoShowsBoxStyles>
      <HomeContentContainer>
        {isLoading && <Typography sx={{ mt: 2, textAlign: 'center' }}>Loading shows…</Typography>}
        {error && (
          <Typography color="error" sx={{ mt: 2, textAlign: 'center' }}>
            Could not load events from Cable.
          </Typography>
        )}
        {!isLoading &&
          (todays.length > 0 ? (
            <TodayShowsGrid shows={todays} />
          ) : (
            upcoming.map((event) => (
              <HomeUpcomingCard key={event.eventId} event={event} ticketLabel={t('HomeECTicketLink')} />
            ))
          ))}
      </HomeContentContainer>
    </HomeStyles>
  );
}
