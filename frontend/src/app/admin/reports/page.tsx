import type { Metadata } from 'next';
import { connection } from 'next/server';
import { AttendanceReportViewer } from '@/components/admin/AttendanceReportViewer';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { parseMonthValue } from '@/lib/reportUtils';
import type { EmployeeListData } from '@/types/employee';
import type { MonthlyAttendanceReportData } from '@/types/report';

export const metadata: Metadata = {
  title: 'Attendance Reports | LessTaxi HRMS',
  description: 'Review monthly employee attendance sessions and total working hours.',
};

export const instant = false;

interface AdminReportsPageProps {
  searchParams: Promise<{
    employeeId?: string;
    month?: string;
    year?: string;
  }>;
}

export default async function AdminReportsPage({ searchParams }: AdminReportsPageProps) {
  await connection();
  const params = await searchParams;
  const current = getCurrentPeriod();

  let initialMonth = current.month;
  let initialYear = current.year;

  if (params.month) {
    const parsedMonthKey = parseMonthValue(params.month);
    if (parsedMonthKey) {
      initialMonth = parsedMonthKey.month;
      initialYear = parsedMonthKey.year;
    } else {
      const numericMonth = Number(params.month);
      if (Number.isInteger(numericMonth) && numericMonth >= 1 && numericMonth <= 12) {
        initialMonth = numericMonth;
      }
    }
  }

  if (params.year) {
    const numericYear = Number(params.year);
    if (Number.isInteger(numericYear) && numericYear >= 2000 && numericYear <= 2100) {
      initialYear = numericYear;
    }
  }

  const employeeData = await fetchBackendServer<EmployeeListData>('/employees');
  const employees = employeeData?.employees ?? [];

  let initialEmployeeId = '';
  let initialError: string | null = null;

  if (params.employeeId) {
    const queryVal = params.employeeId.trim();
    const matched = employees.find(
      (emp) => emp.id === queryVal || emp.employeeId.toUpperCase() === queryVal.toUpperCase(),
    );
    if (matched) {
      initialEmployeeId = matched.id;
    } else if (employees.length > 0) {
      initialError = `Employee "${queryVal}" was not found. Please select an employee from the dropdown.`;
    }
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
      initialError={initialError}
    />
  );
}
