import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyBackendRequest(`/employees/${encodeURIComponent(id)}/deactivate`, {
    method: 'PATCH',
  });
}
