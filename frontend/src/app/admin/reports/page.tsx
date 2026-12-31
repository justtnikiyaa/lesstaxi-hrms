import { AttendanceReportViewer } from '@/components/admin/AttendanceReportViewer';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentPeriod } from '@/lib/dateFormat';
import type { EmployeeListData } from '@/types/employee';
import type { MonthlyAttendanceReportData } from '@/types/report';

export const instant = false;

interface AdminReportsPageProps {
  searchParams: Promise<{
    employeeId?: string;
    month?: string;
    year?: string;
  }>;
}

export default async function AdminReportsPage({ searchParams }: AdminReportsPageProps) {
  const params = await searchParams;
  const current = getCurrentPeriod();

  const parsedMonth = Number(params.month);
  const initialMonth =
    Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : current.month;

  const parsedYear = Number(params.year);
  const initialYear =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : current.year;

  const employeeData = await fetchBackendServer<EmployeeListData>('/employees');
  const employees = employeeData?.employees ?? [];

  let initialEmployeeId = '';
  if (params.employeeId) {
    const queryVal = params.employeeId.trim();
    const matched = employees.find(
      (emp) => emp.id === queryVal || emp.employeeId.toUpperCase() === queryVal.toUpperCase(),
    );
    initialEmployeeId = matched?.id ?? '';
  } else if (employees.length > 0) {
    initialEmployeeId = employees[0].id;
  }

  let initialReport: MonthlyAttendanceReportData | null = null;
  if (initialEmployeeId) {
    const reportQuery = new URLSearchParams({
      employeeId: initialEmployeeId,
      month: String(initialMonth),
      year: String(initialYear),
    });
    initialReport = await fetchBackendServer<MonthlyAttendanceReportData>(
      `/reports/attendance?${reportQuery.toString()}`,
    );
  }

  return (
    <AttendanceReportViewer
      employees={employees}
      initialEmployeeId={initialEmployeeId}
      initialMonth={initialMonth}
      initialYear={initialYear}
      initialReport={initialReport}
    />
  );
}
