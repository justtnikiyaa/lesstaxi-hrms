import { NextRequest } from 'next/server';
import { parseJsonBody, proxyBackendRequest } from '@/lib/backendProxy';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.toString();
  const query = searchParams ? `?${searchParams}` : '';
  return proxyBackendRequest(`/employees${query}`, { method: 'GET' });
}

export async function POST(request: NextRequest) {
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;
  return proxyBackendRequest('/employees', { method: 'POST', body: parsedBody.data });
}
