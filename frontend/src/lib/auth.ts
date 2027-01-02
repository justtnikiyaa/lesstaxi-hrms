import type { JwtPayload, UserRole } from '@/types/auth';

export const AUTH_COOKIE_NAME = 'hrms_token';
export const MUST_CHANGE_COOKIE_NAME = 'hrms_must_change';
export const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function getBackendApiUrl(): string {
  const url =
    process.env.BACKEND_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';
  return url.replace(/\/+$/, '');
}

export function isAdminRole(role: UserRole): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function getDashboardPath(role: UserRole): string {
  return isAdminRole(role) ? '/admin/dashboard' : '/employee/dashboard';
}

/**
 * Decodes a JWT payload (Edge- and Node-compatible) and checks expiration.
 * Cryptographic signature verification is enforced by the Express backend on every API call.
 */
export function decodeJwtPayload(token: string | undefined): JwtPayload | null {
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const parsed = JSON.parse(json) as Partial<JwtPayload>;

    if (
      typeof parsed.userId !== 'string' ||
      (parsed.role !== 'super_admin' && parsed.role !== 'admin' && parsed.role !== 'employee')
    ) {
      return null;
    }

    if (typeof parsed.exp === 'number' && parsed.exp * 1000 <= Date.now()) {
      return null;
    }

    return {
      userId: parsed.userId,
      role: parsed.role,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
  };
}
