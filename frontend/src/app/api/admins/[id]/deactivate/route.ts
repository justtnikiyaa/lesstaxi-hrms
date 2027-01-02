import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  return proxyBackendRequest(`/admins/${encodeURIComponent(id)}/deactivate`, {
    method: 'PATCH',
    body: {},
  });
}
