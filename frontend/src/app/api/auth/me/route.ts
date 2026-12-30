import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, MUST_CHANGE_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        },
        { status: 401 },
      );
    }

    const backendRes = await fetch(`${getBackendApiUrl()}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    const payload = await backendRes.json();
    const response = NextResponse.json(payload, { status: backendRes.status });

    if (backendRes.status === 401 || backendRes.status === 403) {
      response.cookies.delete(AUTH_COOKIE_NAME);
      response.cookies.delete(MUST_CHANGE_COOKIE_NAME);
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'Unable to reach the authentication server. Please try again.',
        },
      },
      { status: 503 },
    );
  }
}
