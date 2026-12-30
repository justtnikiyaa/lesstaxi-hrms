import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';

interface ProxyOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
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
      return NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        },
        { status: 401 },
      );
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

    const payload = await backendRes.json();
    return NextResponse.json(payload, { status: backendRes.status });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'Unable to reach the backend server. Please try again.',
        },
      },
      { status: 503 },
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
