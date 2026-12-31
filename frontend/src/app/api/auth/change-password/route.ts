import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  AUTH_COOKIE_NAME,
  MUST_CHANGE_COOKIE_NAME,
  decodeJwtPayload,
  getBackendApiUrl,
} from '@/lib/auth';
import { createErrorResponse, parseJsonBody } from '@/lib/backendProxy';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return createErrorResponse(401, 'UNAUTHORIZED', 'Authentication required');
  }

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  try {
    const backendRes = await fetch(`${getBackendApiUrl()}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(parsedBody.data),
      cache: 'no-store',
    });

    const payload = await backendRes.json();

    if (!backendRes.ok || !payload.success) {
      return NextResponse.json(payload, { status: backendRes.status });
    }

    const decoded = decodeJwtPayload(token);
    const response = NextResponse.json(
      {
        success: true,
        data: {
          ...payload.data,
          role: decoded?.role ?? 'employee',
        },
      },
      { status: 200 },
    );

    response.cookies.delete(MUST_CHANGE_COOKIE_NAME);
    return response;
  } catch {
    return createErrorResponse(
      503,
      'BACKEND_UNAVAILABLE',
      'Unable to reach the authentication server. Please try again.',
    );
  }
}
