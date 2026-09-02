import SentimentVeryDissatisfiedIcon from '@mui/icons-material/SentimentVeryDissatisfied';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { NoShowSubTitleStyles, NoShowTitleStyles, NoShowsBanner } from './styledComponents';

const iconStyles = {
  fontSize: 'inherit',
  justifySelf: 'center',
  alignSelf: 'center',
};

export function NoShows() {
  const { t } = useTranslation('NoShows');

  return (
    <NoShowsBanner>
      <NoShowTitleStyles variant="h3">
        {t('NoShowsTitle')}
        <SentimentVeryDissatisfiedIcon sx={iconStyles} />
      </NoShowTitleStyles>
      <Box sx={{ fontSize: '128px' }} />
      <NoShowSubTitleStyles variant="h3">{t('NoShowsSubtitles')}</NoShowSubTitleStyles>
    </NoShowsBanner>
  );
}
