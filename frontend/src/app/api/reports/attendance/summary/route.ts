import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.toString();
  const query = searchParams ? `?${searchParams}` : '';
  return proxyBackendRequest(`/reports/attendance/summary${query}`, { method: 'GET' });
}
