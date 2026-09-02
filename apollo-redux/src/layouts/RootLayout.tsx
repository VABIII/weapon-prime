import { Outlet } from 'react-router-dom';
import { HeaderBar } from '../components/HeaderBar';
import { FooterBar } from '../components/FooterBar';
import { Box } from '@mui/material';

export function RootLayout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <HeaderBar />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      <FooterBar />
    </Box>
  );
}
