const baseUrl = () => (process.env.CABLE_BASE_URL || 'http://localhost:5265').replace(/\/$/, '');

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

export async function getMercuryAccessToken(): Promise<string | undefined> {
  if (process.env.MERCURY_SERVICE_ACCOUNT_TOKEN) {
    return process.env.MERCURY_SERVICE_ACCOUNT_TOKEN;
  }

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.accessToken;
  }

  const email = process.env.MERCURY_SERVICE_EMAIL || 'mercury-service@chattlivemusic.local';
  const password = process.env.MERCURY_SERVICE_PASSWORD;
  if (!password) return undefined;

  const res = await fetch(`${baseUrl()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return undefined;

  const body = (await res.json()) as { accessToken: string; expiresInMinutes?: number };
  cachedToken = {
    accessToken: body.accessToken,
    expiresAt: Date.now() + (body.expiresInMinutes ?? 60) * 60_000,
  };
  return body.accessToken;
}
