import { NextResponse } from 'next/server';
import {
  AUTH_COOKIE_NAME,
  MUST_CHANGE_COOKIE_NAME,
  getBackendApiUrl,
  getCookieOptions,
} from '@/lib/auth';
import { createErrorResponse, parseJsonBody } from '@/lib/backendProxy';
import type { ApiErrorResponse, ApiSuccessResponse, AuthUser } from '@/types/auth';

interface BackendLoginData {
  token: string;
  mustChangePassword: boolean;
  user: AuthUser;
}

export async function POST(request: Request) {
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  try {
    const backendRes = await fetch(`${getBackendApiUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsedBody.data),
      cache: 'no-store',
    });

    const payload = (await backendRes.json()) as
      ApiSuccessResponse<BackendLoginData> | ApiErrorResponse;

    if (!backendRes.ok || !payload.success) {
      return NextResponse.json(payload, { status: backendRes.status });
    }

    const { token, mustChangePassword, user } = payload.data;
    const response = NextResponse.json(
      {
        success: true,
        data: { mustChangePassword, user },
      },
      { status: 200 },
    );

    const cookieOptions = getCookieOptions();
    response.cookies.set(AUTH_COOKIE_NAME, token, cookieOptions);

    if (mustChangePassword) {
      response.cookies.set(MUST_CHANGE_COOKIE_NAME, '1', cookieOptions);
    } else {
      response.cookies.delete(MUST_CHANGE_COOKIE_NAME);
    }

    return response;
  } catch {
    return createErrorResponse(
      503,
      'BACKEND_UNAVAILABLE',
      'Unable to reach the authentication server. Please try again.',
    );
  }
}
