import { NextRequest } from 'next/server';
import { parseJsonBody, proxyBackendRequest } from '@/lib/backendProxy';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  return proxyBackendRequest(`/admins/${encodeURIComponent(id)}`, { method: 'GET' });
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;
  return proxyBackendRequest(`/admins/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: parsedBody.data,
  });
}
