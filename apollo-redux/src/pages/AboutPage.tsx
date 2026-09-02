import { Container, Typography } from '@mui/material';
import Markdown from 'markdown-to-jsx';
import { useTranslation } from 'react-i18next';
import { PageSeo } from '../components/PageSeo';
import { colors } from '../theme';
import { pageTitle } from '../seo/siteConfig';

export function AboutPage() {
  const { t } = useTranslation('About');
  const paragraphs = t('AboutBodyContent', { returnObjects: true }) as string[];

  return (
    <Container sx={{ py: 4, maxWidth: 800 }}>
      <PageSeo
        title={pageTitle('About')}
        description={t('AboutTitle')}
        canonicalPath="/about"
      />
      <Typography variant="h3" sx={{ color: colors.mandarin, mb: 3 }}>
        {t('AboutTitle')}
      </Typography>
      {paragraphs.map((p, i) => (
        <Typography key={i} paragraph>
          {p}
        </Typography>
      ))}
      <Typography variant="h5" sx={{ mt: 4, color: colors.mandarin }}>
        {t('GetInvolvedTitle')}
      </Typography>
      <Typography paragraph>
        {t('GetInvolvedBody')}
        <Markdown>{t('ClmContact')}</Markdown>
      </Typography>
      <Typography variant="h5" sx={{ mt: 2, color: colors.mandarin }}>
        {t('ConnectTitle')}
      </Typography>
      <Typography paragraph>{t('ConnectBody')}</Typography>
    </Container>
  );
}
