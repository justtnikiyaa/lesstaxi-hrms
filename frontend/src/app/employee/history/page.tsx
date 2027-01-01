import type { Metadata } from 'next';
import { connection } from 'next/server';
import { AttendanceHistoryView } from '@/components/employee/AttendanceHistoryView';
import type { HistoryFilterMode } from '@/hooks/useAttendanceHistory';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { formatMonthValue, parseMonthValue } from '@/lib/reportUtils';
import type { AttendanceHistoryData } from '@/types/attendance';

export const metadata: Metadata = {
  title: 'Attendance History | LessTaxi HRMS',
  description: 'Review your past attendance sessions and daily working hours.',
};

export const instant = false;

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface EmployeeHistoryPageProps {
  searchParams: Promise<{
    month?: string;
    startDate?: string;
    endDate?: string;
  }>;
}

export default async function EmployeeHistoryPage({ searchParams }: EmployeeHistoryPageProps) {
  await connection();
  const params = await searchParams;
  const current = getCurrentPeriod();

  const rawStart = params.startDate?.trim() ?? '';
  const rawEnd = params.endDate?.trim() ?? '';
  const initialStartDate = DATE_KEY_REGEX.test(rawStart) ? rawStart : '';
  const initialEndDate = DATE_KEY_REGEX.test(rawEnd) ? rawEnd : '';

  const hasValidRange =
    (initialStartDate !== '' || initialEndDate !== '') &&
    !(initialStartDate && initialEndDate && initialStartDate > initialEndDate);

  let initialYear = current.year;
  let initialMonth = current.month;

  if (params.month) {
    const parsed = parseMonthValue(params.month);
    if (parsed) {
      initialYear = parsed.year;
      initialMonth = parsed.month;
    }
  }

  const initialMode: HistoryFilterMode = hasValidRange ? 'range' : 'month';

  const query = new URLSearchParams();
  if (initialMode === 'range') {
    if (initialStartDate) query.set('startDate', initialStartDate);
    if (initialEndDate) query.set('endDate', initialEndDate);
    query.set('limit', '60');
  } else {
    query.set('month', formatMonthValue(initialYear, initialMonth));
    query.set('limit', '31');
  }

  const historyData = await fetchBackendServer<AttendanceHistoryData>(
    `/attendance/history?${query.toString()}`,
  );

  const initialHistory: AttendanceHistoryData = historyData ?? {
    records: [],
    summary: {
      standardDailyHours: 8,
      totalDays: 0,
      totalMinutes: 0,
      totalHours: 0,
      regularMinutes: 0,
      regularHours: 0,
      overtimeMinutes: 0,
      overtimeHours: 0,
    },
  };

  return (
    <AttendanceHistoryView
      initialHistory={initialHistory}
      initialMode={initialMode}
      initialYear={initialYear}
      initialMonth={initialMonth}
      initialStartDate={initialStartDate}
      initialEndDate={initialEndDate}
    />
  );
}
