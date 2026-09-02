import { Alert, Box, Button, Card, Container, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, Navigate, useLocation } from 'react-router-dom';
import { PageSeo } from '../components/PageSeo';
import { useAuth } from '../auth/AuthContext';
import { pageTitle } from '../seo/siteConfig';
import { colors } from '../theme';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('demo@chattlivemusic.local');
  const [password, setPassword] = useState('CommunityDev123!');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <PageSeo title={pageTitle('Sign in')} noindex canonicalPath="/login" />
      <Card sx={{ p: 4 }}>
        <Typography variant="h4" sx={{ color: colors.mandarin, mb: 2 }}>
          Sign in
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Dev account: demo@chattlivemusic.local / CommunityDev123!
        </Typography>
        <Box component="form" onSubmit={(e) => void handleSubmit(e)}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            required
            sx={{ mb: 2 }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            required
            sx={{ mb: 2 }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Button type="submit" variant="contained" disabled={submitting} sx={{ bgcolor: colors.mandarin }}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </Box>
        <Typography sx={{ mt: 2 }}>
          <RouterLink to="/">Back to shows</RouterLink>
        </Typography>
      </Card>
    </Container>
  );
}
