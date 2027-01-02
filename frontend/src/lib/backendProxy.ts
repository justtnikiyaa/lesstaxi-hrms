import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';

interface ProxyOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

export function createErrorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: { code, message },
    },
    { status },
  );
}

/**
 * Safely parses a JSON request body inside a Next.js Route Handler.
 * Returns `{ ok: true, data }` or `{ ok: false, response }` with a 400 error.
 */
export async function parseJsonBody(
  request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: createErrorResponse(400, 'INVALID_JSON', 'Invalid JSON request body'),
    };
  }
}

/**
 * Forwards an authenticated request from a Next.js Route Handler to the Express backend
 * using the httpOnly JWT cookie.
 */
export async function proxyBackendRequest(path: string, options: ProxyOptions = {}) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return createErrorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const backendRes = await fetch(`${getBackendApiUrl()}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });

    const contentType = backendRes.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return createErrorResponse(
        backendRes.status >= 400 ? backendRes.status : 502,
        'INVALID_BACKEND_RESPONSE',
        'Unexpected response from the backend server. Please try again.',
      );
    }

    const payload = await backendRes.json();
    return NextResponse.json(payload, {
      status: backendRes.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return createErrorResponse(
      503,
      'BACKEND_UNAVAILABLE',
      'Unable to reach the backend server. Please try again.',
    );
  }
}

/**
 * Fetches JSON directly from the Express backend inside a Server Component using the
 * httpOnly JWT cookie. Returns null on failure or non-2xx responses.
 */
export async function fetchBackendServer<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const res = await fetch(`${getBackendApiUrl()}${path}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { success: boolean; data?: T };
    return payload.success && payload.data ? payload.data : null;
  } catch {
    return null;
  }
}
