'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { formatMonthValue, parseMonthValue, shiftMonth } from '@/lib/reportUtils';
import type { AttendanceHistoryData } from '@/types/attendance';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';

export type HistoryFilterMode = 'month' | 'range';

interface UseAttendanceHistoryOptions {
  initialHistory: AttendanceHistoryData;
  initialMode: HistoryFilterMode;
  initialYear: number;
  initialMonth: number;
  initialStartDate: string;
  initialEndDate: string;
}

export function useAttendanceHistory({
  initialHistory,
  initialMode,
  initialYear,
  initialMonth,
  initialStartDate,
  initialEndDate,
}: UseAttendanceHistoryOptions) {
  const router = useRouter();
  const toast = useToast();

  const [history, setHistory] = useState<AttendanceHistoryData>(initialHistory);
  const [filterMode, setFilterMode] = useState<HistoryFilterMode>(initialMode);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [startDate, setStartDate] = useState<string>(initialStartDate);
  const [endDate, setEndDate] = useState<string>(initialEndDate);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const fetchHistory = useCallback(
    async (opts: {
      mode: HistoryFilterMode;
      year: number;
      month: number;
      start: string;
      end: string;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);

      const apiParams = new URLSearchParams();
      const urlParams = new URLSearchParams();

      if (opts.mode === 'month') {
        const monthKey = formatMonthValue(opts.year, opts.month);
        apiParams.set('month', monthKey);
        apiParams.set('limit', '31');
        urlParams.set('month', monthKey);
      } else {
        if (opts.start) {
          apiParams.set('startDate', opts.start);
          urlParams.set('startDate', opts.start);
        }
        if (opts.end) {
          apiParams.set('endDate', opts.end);
          urlParams.set('endDate', opts.end);
        }
        apiParams.set('limit', '60');
      }

      const nextUrl = urlParams.toString()
        ? `/employee/history?${urlParams.toString()}`
        : '/employee/history';
      router.replace(nextUrl, { scroll: false });

      try {
        const res = await fetch(`/api/attendance/history?${apiParams.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<AttendanceHistoryData> | ApiErrorResponse;

        if (controller.signal.aborted) return;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to load attendance history.')
            : 'Failed to load attendance history.';
          setError(message);
          toast.error(message);
          return;
        }

        setHistory(payload.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = 'Unable to reach the server to load attendance history.';
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [router, toast],
  );

  const switchMode = useCallback(
    (mode: HistoryFilterMode) => {
      setFilterMode(mode);
      setError(null);
      if (mode === 'month') {
        void fetchHistory({
          mode: 'month',
          year: selectedYear,
          month: selectedMonth,
          start: startDate,
          end: endDate,
        });
      }
    },
    [endDate, fetchHistory, selectedMonth, selectedYear, startDate],
  );

  const selectMonthValue = useCallback(
    (value: string) => {
      const parsed = parseMonthValue(value);
      if (!parsed) return;
      setSelectedYear(parsed.year);
      setSelectedMonth(parsed.month);
      void fetchHistory({
        mode: 'month',
        year: parsed.year,
        month: parsed.month,
        start: startDate,
        end: endDate,
      });
    },
    [endDate, fetchHistory, startDate],
  );

  const stepMonth = useCallback(
    (deltaMonths: number) => {
      const next = shiftMonth(selectedYear, selectedMonth, deltaMonths);
      setSelectedYear(next.year);
      setSelectedMonth(next.month);
      void fetchHistory({
        mode: 'month',
        year: next.year,
        month: next.month,
        start: startDate,
        end: endDate,
      });
    },
    [endDate, fetchHistory, selectedMonth, selectedYear, startDate],
  );

  const resetCurrentMonth = useCallback(() => {
    const current = getCurrentPeriod();
    setFilterMode('month');
    setSelectedYear(current.year);
    setSelectedMonth(current.month);
    void fetchHistory({
      mode: 'month',
      year: current.year,
      month: current.month,
      start: startDate,
      end: endDate,
    });
  }, [endDate, fetchHistory, startDate]);

  const applyDateRange = useCallback(() => {
    if (startDate && endDate && startDate > endDate) {
      const message = 'Start date cannot be after end date.';
      setError(message);
      toast.error(message);
      return;
    }
    void fetchHistory({
      mode: 'range',
      year: selectedYear,
      month: selectedMonth,
      start: startDate,
      end: endDate,
    });
  }, [endDate, fetchHistory, selectedMonth, selectedYear, startDate, toast]);

  const clearDateRange = useCallback(() => {
    setStartDate('');
    setEndDate('');
    void fetchHistory({
      mode: 'range',
      year: selectedYear,
      month: selectedMonth,
      start: '',
      end: '',
    });
  }, [fetchHistory, selectedMonth, selectedYear]);

  const refresh = useCallback(() => {
    void fetchHistory({
      mode: filterMode,
      year: selectedYear,
      month: selectedMonth,
      start: startDate,
      end: endDate,
    });
  }, [endDate, fetchHistory, filterMode, selectedMonth, selectedYear, startDate]);

  return {
    history,
    filterMode,
    selectedYear,
    selectedMonth,
    monthValue: formatMonthValue(selectedYear, selectedMonth),
    startDate,
    endDate,
    isLoading,
    error,
    setStartDate,
    setEndDate,
    switchMode,
    selectMonthValue,
    stepMonth,
    resetCurrentMonth,
    applyDateRange,
    clearDateRange,
    refresh,
  };
}
