import { proxyBackendRequest } from '@/lib/backendProxy';

export async function GET() {
  return proxyBackendRequest('/attendance/today', { method: 'GET' });
}
