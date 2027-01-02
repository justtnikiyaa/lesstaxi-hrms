import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  return proxyBackendRequest(`/employees/${encodeURIComponent(id)}/reset-password`, {
    method: 'POST',
    body: {},
  });
}
