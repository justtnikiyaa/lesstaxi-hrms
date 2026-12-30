import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';
import type { ApiSuccessResponse, AuthUser } from '@/types/auth';

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const res = await fetch(`${getBackendApiUrl()}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as ApiSuccessResponse<{ user: AuthUser }>;
    return payload.success ? payload.data.user : null;
  } catch {
    return null;
  }
}
