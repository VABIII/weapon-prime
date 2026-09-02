import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { clearAuth, loadAuth, saveAuth, type StoredAuth } from './authStorage';
import { login as apiLogin, logout as apiLogout } from '../api/cableClient';

type AuthContextValue = {
  auth: StoredAuth | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadAuth());

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await apiLogin(email, password);
    const stored: StoredAuth = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      email: tokens.email,
    };
    saveAuth(stored);
    setAuth(stored);
  }, []);

  const logout = useCallback(async () => {
    if (auth?.refreshToken) {
      try {
        await apiLogout(auth.refreshToken);
      } catch {
        /* ignore */
      }
    }
    clearAuth();
    setAuth(null);
  }, [auth?.refreshToken]);

  const value = useMemo(
    () => ({
      auth,
      isAuthenticated: auth != null,
      login,
      logout,
    }),
    [auth, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useAccessToken(): string | undefined {
  return useAuth().auth?.accessToken;
}
