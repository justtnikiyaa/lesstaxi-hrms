import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, MUST_CHANGE_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (token) {
    // Best-effort notification to backend; local cookie clearance always succeeds.
    await fetch(`${getBackendApiUrl()}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    }).catch(() => undefined);
  }

  const response = NextResponse.json(
    { success: true, data: { message: 'Logged out successfully' } },
    { status: 200 },
  );

  response.cookies.delete(AUTH_COOKIE_NAME);
  response.cookies.delete(MUST_CHANGE_COOKIE_NAME);
  return response;
}
