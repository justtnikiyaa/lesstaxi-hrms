import { NextRequest } from 'next/server';
import { proxyBackendRequest } from '@/lib/backendProxy';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return proxyBackendRequest(`/employees/${encodeURIComponent(id)}`, { method: 'GET' });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json();
  return proxyBackendRequest(`/employees/${encodeURIComponent(id)}`, { method: 'PUT', body });
}
