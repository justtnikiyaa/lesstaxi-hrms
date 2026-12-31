import { proxyBackendRequest } from '@/lib/backendProxy';

export async function POST() {
  return proxyBackendRequest('/attendance/check-out', { method: 'POST' });
}
