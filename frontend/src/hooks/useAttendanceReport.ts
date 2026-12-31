'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { formatMonthValue, parseMonthValue, shiftMonth } from '@/lib/reportUtils';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee, EmployeeListData } from '@/types/employee';
import type { MonthlyAttendanceReportData } from '@/types/report';

interface UseAttendanceReportOptions {
  initialEmployees: Employee[];
  initialEmployeeId: string;
  initialMonth: number;
  initialYear: number;
  initialReport: MonthlyAttendanceReportData | null;
  initialError?: string | null;
}

export function useAttendanceReport({
  initialEmployees,
  initialEmployeeId,
  initialMonth,
  initialYear,
  initialReport,
  initialError = null,
}: UseAttendanceReportOptions) {
  const router = useRouter();
  const toast = useToast();

  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState<boolean>(
    initialEmployees.length === 0,
  );

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(initialEmployeeId);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);

  const [report, setReport] = useState<MonthlyAttendanceReportData | null>(initialReport);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(initialError);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function syncEmployees() {
      try {
        const res = await fetch('/api/employees', {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<EmployeeListData> | ApiErrorResponse;

        if (!controller.signal.aborted && res.ok && payload.success) {
          setEmployees(payload.data.employees);
        }
      } catch {
        // Keep server-hydrated employees if background refresh fails.
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingEmployees(false);
        }
      }
    }

    void syncEmployees();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const fetchReport = useCallback(
    async (employeeId: string, month: number, year: number) => {
      abortRef.current?.abort();

      if (!employeeId) {
        setReport(null);
        setError(null);
        setIsLoadingReport(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoadingReport(true);
      setError(null);

      const params = new URLSearchParams({
        employeeId,
        month: String(month),
        year: String(year),
      });

      router.replace(`/admin/reports?${params.toString()}`, { scroll: false });

      try {
        const res = await fetch(`/api/reports/attendance?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<MonthlyAttendanceReportData> | ApiErrorResponse;

        if (controller.signal.aborted) return;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to load attendance report.')
            : 'Failed to load attendance report.';
          setReport(null);
          setError(message);
          toast.error(message);
          return;
        }

        setReport(payload.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = 'Unable to reach the server to generate the attendance report.';
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingReport(false);
        }
      }
    },
    [router, toast],
  );

  const selectEmployee = useCallback(
    (nextEmployeeId: string) => {
      setSelectedEmployeeId(nextEmployeeId);
      void fetchReport(nextEmployeeId, selectedMonth, selectedYear);
    },
    [fetchReport, selectedMonth, selectedYear],
  );

  const selectMonthValue = useCallback(
    (monthValue: string) => {
      const parsed = parseMonthValue(monthValue);
      if (!parsed) return;
      setSelectedYear(parsed.year);
      setSelectedMonth(parsed.month);
      if (selectedEmployeeId) {
        void fetchReport(selectedEmployeeId, parsed.month, parsed.year);
      }
    },
    [fetchReport, selectedEmployeeId],
  );

  const stepMonth = useCallback(
    (deltaMonths: number) => {
      const next = shiftMonth(selectedYear, selectedMonth, deltaMonths);
      setSelectedYear(next.year);
      setSelectedMonth(next.month);
      if (selectedEmployeeId) {
        void fetchReport(selectedEmployeeId, next.month, next.year);
      }
    },
    [fetchReport, selectedEmployeeId, selectedMonth, selectedYear],
  );

  const resetToCurrentMonth = useCallback(() => {
    const current = getCurrentPeriod();
    setSelectedYear(current.year);
    setSelectedMonth(current.month);
    if (selectedEmployeeId) {
      void fetchReport(selectedEmployeeId, current.month, current.year);
    }
  }, [fetchReport, selectedEmployeeId]);

  const refreshReport = useCallback(() => {
    if (selectedEmployeeId) {
      void fetchReport(selectedEmployeeId, selectedMonth, selectedYear);
    }
  }, [fetchReport, selectedEmployeeId, selectedMonth, selectedYear]);

  return {
    employees,
    isLoadingEmployees,
    selectedEmployeeId,
    selectedMonth,
    selectedYear,
    monthValue: formatMonthValue(selectedYear, selectedMonth),
    report,
    isLoadingReport,
    error,
    selectEmployee,
    selectMonthValue,
    stepMonth,
    resetToCurrentMonth,
    refreshReport,
  };
}
