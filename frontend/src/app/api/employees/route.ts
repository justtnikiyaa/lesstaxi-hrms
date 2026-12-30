import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.toString();
  const query = searchParams ? `?${searchParams}` : '';
  return proxyBackendRequest(`/employees${query}`, { method: 'GET' });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  return proxyBackendRequest('/employees', { method: 'POST', body });
}
