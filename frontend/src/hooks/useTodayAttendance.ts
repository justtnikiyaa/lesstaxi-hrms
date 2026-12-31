'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import { formatTime } from '@/lib/dateFormat';
import type { AttendanceActionData, AttendanceDay, TodayAttendanceData } from '@/types/attendance';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';

export function useTodayAttendance(initialToday: AttendanceDay) {
  const toast = useToast();
  const [today, setToday] = useState<AttendanceDay>(initialToday);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshToday = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/attendance/today', { cache: 'no-store' });
      const payload = (await res.json()) as
        ApiSuccessResponse<TodayAttendanceData> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, "Failed to load today's attendance.")
          : "Failed to load today's attendance.";
        setError(message);
        toast.error(message);
        return;
      }

      setToday(payload.data.attendance);
      setError(null);
    } catch {
      const message = "Unable to reach the server to load today's attendance.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSyncing(false);
    }
  }, [toast]);

  useEffect(() => {
    const controller = new AbortController();

    async function syncOnMount() {
      try {
        const res = await fetch('/api/attendance/today', {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<TodayAttendanceData> | ApiErrorResponse;

        if (!controller.signal.aborted && res.ok && payload.success) {
          setToday(payload.data.attendance);
        }
      } catch {
        // Keep server-hydrated state if initial background sync fails.
      }
    }

    void syncOnMount();
    return () => controller.abort();
  }, []);

  const recordAction = useCallback(
    async (action: 'check-in' | 'check-out') => {
      setIsMutating(true);
      setError(null);
      setFeedback(null);

      try {
        const res = await fetch(`/api/attendance/${action}`, { method: 'POST' });
        const payload = (await res.json()) as
          ApiSuccessResponse<AttendanceActionData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const fallback = `Failed to ${action === 'check-in' ? 'check in' : 'check out'}.`;
          const message = !payload.success ? getApiErrorMessage(payload, fallback) : fallback;
          setError(message);
          toast.error(message);
          return;
        }

        setToday(payload.data.attendance);
        const timestamp =
          action === 'check-in'
            ? formatTime(payload.data.session.checkIn)
            : formatTime(payload.data.session.checkOut);
        const successMessage =
          action === 'check-in'
            ? `Checked in successfully at ${timestamp}.`
            : `Checked out successfully at ${timestamp}.`;
        setFeedback(successMessage);
        toast.success(successMessage);

        // Re-fetch /api/attendance/today to ensure full server state parity.
        await refreshToday();
      } catch {
        const message = 'Network error while recording attendance. Please try again.';
        setError(message);
        toast.error(message);
      } finally {
        setIsMutating(false);
      }
    },
    [refreshToday, toast],
  );

  return {
    today,
    isSyncing,
    isMutating,
    feedback,
    error,
    clearFeedback: () => setFeedback(null),
    clearError: () => setError(null),
    refreshToday,
    checkIn: () => recordAction('check-in'),
    checkOut: () => recordAction('check-out'),
  };
}
