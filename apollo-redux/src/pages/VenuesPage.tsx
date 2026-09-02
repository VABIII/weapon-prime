import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import {
  VenueCard,
  VenueCardImgStyles,
  VenueCardTextStyles,
  VenueContainerStyles,
  VenueListStyles,
  VenuesTitleStyles,
} from '../components/styledComponents';
import { VENUE_META_LIST } from '../constants/venueMeta';
import { CITY_NAME, pageTitle, venuePath } from '../seo/siteConfig';

const titleKey: Record<string, string> = {
  walker: 'WalkerCardTitle',
  soldier: 'SoldierCardTitle',
  signal: 'SignalCardTitle',
  caverns: 'CavernsCardTitle',
  barkinglegs: 'BarkingLegsCardTitle',
  barrelhouse: 'BarrelhouseCardTitle',
  tivoli: 'TivoliCardTitle',
};

export function VenuesPage() {
  const navigate = useNavigate();
  const { t } = useTranslation('Venues');

  return (
    <VenueContainerStyles>
      <PageSeo
        title={pageTitle(`Live Venues in ${CITY_NAME}`)}
        description={`Browse Chattanooga live music venues — The Signal, Tivoli Theatre, The Caverns, Walker Theatre, and more.`}
        canonicalPath="/venues"
      />
      <VenuesTitleStyles variant="h3">{t('VenuesPageTitle')}</VenuesTitleStyles>
      <VenueListStyles>
        {VENUE_META_LIST.map((venue) => (
          <VenueCard key={venue.slug} hoverShadow={10} onClick={() => navigate(venuePath(venue.slug))}>
            <VenueCardImgStyles src={venue.logoSrc} alt="" />
            <VenueCardTextStyles>{t(titleKey[venue.slug])}</VenueCardTextStyles>
          </VenueCard>
        ))}
      </VenueListStyles>
    </VenueContainerStyles>
  );
}
