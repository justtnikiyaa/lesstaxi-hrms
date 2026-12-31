import type { ApiErrorResponse } from '@/types/auth';

/**
 * Extracts a human-readable error message from either `{ success: false, message }`
 * or `{ success: false, error: { message } }` API responses.
 */
export function getApiErrorMessage(
  payload: Partial<ApiErrorResponse> | null | undefined,
  fallback: string,
): string {
  if (!payload) return fallback;
  if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
    return payload.message;
  }
  if (typeof payload.error?.message === 'string' && payload.error.message.trim().length > 0) {
    return payload.error.message;
  }
  return fallback;
}
