import { proxyBackendRequest } from '@/lib/backendProxy';

export async function GET() {
  return proxyBackendRequest('/reports/dashboard', { method: 'GET' });
}
