import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, getBackendApiUrl } from '@/lib/auth';
import { createErrorResponse } from '@/lib/backendProxy';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return createErrorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const searchParams = request.nextUrl.searchParams.toString();
    const query = searchParams ? `?${searchParams}` : '';

    const backendRes = await fetch(`${getBackendApiUrl()}/reports/attendance/export${query}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (!backendRes.ok) {
      const contentType = backendRes.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const payload = await backendRes.json();
        return NextResponse.json(payload, { status: backendRes.status });
      }
      return createErrorResponse(
        backendRes.status,
        'EXPORT_FAILED',
        'Unable to export attendance Excel sheet.',
      );
    }

    const buffer = await backendRes.arrayBuffer();
    const disposition =
      backendRes.headers.get('content-disposition') ??
      'attachment; filename="lesstaxi-attendance.xlsx"';
    const contentType =
      backendRes.headers.get('content-type') ??
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': disposition,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return createErrorResponse(
      503,
      'BACKEND_UNAVAILABLE',
      'Unable to reach the backend server to export the Excel sheet.',
    );
  }
}
