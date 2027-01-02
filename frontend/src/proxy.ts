import { NextRequest, NextResponse } from 'next/server';
import {
  AUTH_COOKIE_NAME,
  MUST_CHANGE_COOKIE_NAME,
  decodeJwtPayload,
  getDashboardPath,
  isAdminRole,
} from '@/lib/auth';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const mustChange = request.cookies.get(MUST_CHANGE_COOKIE_NAME)?.value === '1';
  const payload = decodeJwtPayload(token);

  const isSuperAdminRoute = pathname.startsWith('/admin/admins');
  const isAdminRoute = pathname.startsWith('/admin');
  const isEmployeeRoute = pathname.startsWith('/employee');
  const isChangePasswordRoute = pathname === '/change-password';
  const isLoginRoute = pathname === '/login';
  const isRootRoute = pathname === '/';

  // Unauthenticated or expired token
  if (!payload) {
    if (isAdminRoute || isEmployeeRoute || isChangePasswordRoute || isRootRoute) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      if (token) {
        response.cookies.delete(AUTH_COOKIE_NAME);
        response.cookies.delete(MUST_CHANGE_COOKIE_NAME);
      }
      return response;
    }
    return NextResponse.next();
  }

  // Enforce mandatory password change before accessing any dashboard
  if (mustChange) {
    if (!isChangePasswordRoute) {
      return NextResponse.redirect(new URL('/change-password', request.url));
    }
    return NextResponse.next();
  }

  // Already logged in -> skip login, root, and forced-reset screen once password is set
  if (isLoginRoute || isRootRoute || isChangePasswordRoute) {
    return NextResponse.redirect(new URL(getDashboardPath(payload.role), request.url));
  }

  // Role-based route guards
  if (isSuperAdminRoute && payload.role !== 'super_admin') {
    const fallback = isAdminRole(payload.role) ? '/admin/dashboard' : '/employee/dashboard';
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  if (isAdminRoute && !isAdminRole(payload.role)) {
    return NextResponse.redirect(new URL('/employee/dashboard', request.url));
  }

  if (isEmployeeRoute && payload.role !== 'employee') {
    return NextResponse.redirect(new URL('/admin/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/change-password', '/admin/:path*', '/employee/:path*'],
};
