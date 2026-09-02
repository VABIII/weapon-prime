const ACCESS_KEY = 'clm_access_token';
const REFRESH_KEY = 'clm_refresh_token';
const EMAIL_KEY = 'clm_user_email';

export type StoredAuth = {
  accessToken: string;
  refreshToken: string;
  email: string;
};

export function loadAuth(): StoredAuth | null {
  const accessToken = localStorage.getItem(ACCESS_KEY);
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  const email = localStorage.getItem(EMAIL_KEY);
  if (!accessToken || !refreshToken || !email) return null;
  return { accessToken, refreshToken, email };
}

export function saveAuth(auth: StoredAuth): void {
  localStorage.setItem(ACCESS_KEY, auth.accessToken);
  localStorage.setItem(REFRESH_KEY, auth.refreshToken);
  localStorage.setItem(EMAIL_KEY, auth.email);
}

export function clearAuth(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(EMAIL_KEY);
}
