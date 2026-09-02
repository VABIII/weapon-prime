import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { venueLogoForName } from '../constants/venueMeta';

type Props = {
  src?: string;
  venueName?: string;
  alt?: string;
  sx?: object;
};

/** Event poster with fallback to venue logo if URL fails or is missing. */
export function EventPosterImg({ src, venueName, alt = '', sx }: Props) {
  const fallback = venueLogoForName(venueName);
  const initial = src || fallback || '';
  const [imgSrc, setImgSrc] = useState(initial);

  useEffect(() => {
    setImgSrc(src || fallback || '');
  }, [src, fallback]);

  if (!imgSrc) return null;

  return (
    <Box
      component="img"
      src={imgSrc}
      alt={alt}
      sx={{ maxWidth: '100%', borderRadius: 2, mb: 2, ...sx }}
      onError={() => {
        if (fallback && imgSrc !== fallback) setImgSrc(fallback);
      }}
    />
  );
}
