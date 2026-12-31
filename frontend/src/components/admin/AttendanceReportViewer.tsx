'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileBarChart2,
  Layers,
  Loader2,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  MONTH_OPTIONS,
  formatDateKey,
  formatDurationMinutes,
  formatTime,
  getMonthLabel,
} from '@/lib/dateFormat';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee } from '@/types/employee';
import type { MonthlyAttendanceReportData } from '@/types/report';

interface AttendanceReportViewerProps {
  employees: Employee[];
  initialEmployeeId: string;
  initialMonth: number;
  initialYear: number;
  initialReport: MonthlyAttendanceReportData | null;
  initialError?: string | null;
}

function buildYearOptions(currentYear: number): number[] {
  const startYear = Math.min(2024, currentYear - 2);
  const years: number[] = [];
  for (let y = currentYear + 1; y >= startYear; y -= 1) {
    years.push(y);
  }
  return years;
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function AttendanceReportViewer({
  employees,
  initialEmployeeId,
  initialMonth,
  initialYear,
  initialReport,
  initialError = null,
}: AttendanceReportViewerProps) {
  const router = useRouter();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(initialEmployeeId);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [report, setReport] = useState<MonthlyAttendanceReportData | null>(initialReport);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const yearOptions = buildYearOptions(initialYear);

  const fetchReport = useCallback(
    async (employeeId: string, month: number, year: number) => {
      if (!employeeId) {
        setReport(null);
        setError(null);
        return;
      }

      setIsLoading(true);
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
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<MonthlyAttendanceReportData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          setReport(null);
          setError(!payload.success ? payload.error.message : 'Failed to load attendance report.');
          return;
        }

        setReport(payload.data);
      } catch {
        setError('Unable to reach the server to generate the attendance report.');
      } finally {
        setIsLoading(false);
      }
    },
    [router],
  );

  function handleEmployeeChange(nextEmployeeId: string) {
    setSelectedEmployeeId(nextEmployeeId);
    void fetchReport(nextEmployeeId, selectedMonth, selectedYear);
  }

  function handleMonthChange(nextMonth: number) {
    setSelectedMonth(nextMonth);
    if (selectedEmployeeId) {
      void fetchReport(selectedEmployeeId, nextMonth, selectedYear);
    }
  }

  function handleYearChange(nextYear: number) {
    setSelectedYear(nextYear);
    if (selectedEmployeeId) {
      void fetchReport(selectedEmployeeId, selectedMonth, nextYear);
    }
  }

  function handleExportCsv() {
    if (!report) return;

    const rows: string[][] = [
      [
        'Employee ID',
        'Employee Name',
        'Department',
        'Date',
        'Sessions',
        'Open Session',
        'Daily Total (Minutes)',
        'Daily Total (Hours)',
      ],
    ];

    for (const day of report.dailyRecords) {
      const sessionsText = day.sessions
        .map((s) => {
          const checkIn = formatTime(s.checkIn);
          const checkOut = s.isOpen ? 'Open' : formatTime(s.checkOut);
          return `${checkIn} - ${checkOut}`;
        })
        .join(' | ');

      rows.push([
        report.employee.employeeId,
        report.employee.fullName,
        report.employee.department,
        day.date,
        sessionsText,
        day.hasOpenSession ? 'Yes' : 'No',
        String(day.totalMinutes),
        day.totalHours.toFixed(2),
      ]);
    }

    rows.push([]);
    rows.push([
      'Monthly Summary',
      `${getMonthLabel(report.period.month)} ${report.period.year}`,
      `Days Worked: ${report.summary.totalDaysWorked}`,
      `Sessions: ${report.summary.totalSessions}`,
      `Open Sessions: ${report.summary.openSessionsCount}`,
      '',
      String(report.summary.totalMinutes),
      report.summary.totalHours.toFixed(2),
    ]);

    const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-${report.employee.employeeId}-${report.period.monthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (employees.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review daily attendance sessions and monthly working hours by employee.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No employees available</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add an employee first to start tracking and generating monthly attendance reports.
          </p>
          <Link
            href="/admin/employees/new"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Employee</span>
          </Link>
        </div>
      </div>
    );
  }

  const employeeInitials = report
    ? report.employee.fullName
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review daily check-in/check-out sessions and monthly total hours per employee.
          </p>
        </div>

        {report && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="report-employee"
              className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Employee
            </label>
            <select
              id="report-employee"
              value={selectedEmployeeId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            >
              <option value="">Select an employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeId}) — {emp.department}
                  {!emp.isActive ? ' [Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="report-month"
              className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Month
            </label>
            <select
              id="report-month"
              value={selectedMonth}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="report-year"
              className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Year
            </label>
            <select
              id="report-year"
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={!selectedEmployeeId || isLoading}
              onClick={() => void fetchReport(selectedEmployeeId, selectedMonth, selectedYear)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Report Content */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-20 text-sm text-slate-500 shadow-2xs">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          <span>Generating monthly attendance report...</span>
        </div>
      ) : !report ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <FileBarChart2 className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Select an employee to view report
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose an employee, month, and year above to inspect daily attendance sessions and total
            working hours.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Employee Info Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-amber-400">
                  {employeeInitials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{report.employee.fullName}</h2>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {report.employee.employeeId}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        report.employee.isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                      }`}
                    >
                      {report.employee.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {report.employee.designation} &middot; {report.employee.department} &middot;{' '}
                    {report.employee.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                  {getMonthLabel(report.period.month)} {report.period.year} (
                  {report.period.startDate} &ndash; {report.period.endDate})
                </div>
                <Link
                  href={`/admin/employees/${report.employee.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <span>Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Summary KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Days Worked
                </span>
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {report.summary.totalDaysWorked}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                In {getMonthLabel(report.period.month)} {report.period.year}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Total Sessions
                </span>
                <Layers className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {report.summary.totalSessions}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Recorded check-in sessions</p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
                  Monthly Total Hours
                </span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatDurationMinutes(report.summary.totalMinutes)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-amber-800">
                {report.summary.totalHours.toFixed(2)} hrs completed
              </p>
            </div>

            <div
              className={`rounded-xl border p-5 shadow-2xs ${
                report.summary.openSessionsCount > 0
                  ? 'border-amber-300 bg-amber-50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-semibold tracking-wider uppercase ${
                    report.summary.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
                  }`}
                >
                  Open Sessions
                </span>
                <AlertTriangle
                  className={`h-4 w-4 ${
                    report.summary.openSessionsCount > 0 ? 'text-amber-600' : 'text-slate-400'
                  }`}
                />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  report.summary.openSessionsCount > 0 ? 'text-amber-900' : 'text-slate-900'
                }`}
              >
                {report.summary.openSessionsCount}
              </p>
              <p
                className={`mt-0.5 text-xs ${
                  report.summary.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
                }`}
              >
                {report.summary.openSessionsCount > 0
                  ? 'Missing check-out (excluded from total)'
                  : 'All sessions closed'}
              </p>
            </div>
          </section>

          {/* Daily Sessions Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">Daily Attendance Breakdown</h3>
              <p className="text-xs text-slate-500">
                Chronological list of daily check-in/check-out sessions and completed working hours.
              </p>
            </div>

            {report.dailyRecords.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Calendar className="mx-auto h-10 w-10 text-slate-300" />
                <h4 className="mt-3 text-sm font-semibold text-slate-900">
                  No attendance records for this month
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  {report.employee.fullName} has no recorded sessions in{' '}
                  {getMonthLabel(report.period.month)} {report.period.year}.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    <tr>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Sessions (Check In &rarr; Check Out)</th>
                      <th className="px-6 py-3.5 text-center">Sessions</th>
                      <th className="px-6 py-3.5 text-right">Daily Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.dailyRecords.map((day) => (
                      <tr key={day.date} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4 align-top whitespace-nowrap">
                          <p className="font-semibold text-slate-900">{formatDateKey(day.date)}</p>
                          <p className="font-mono text-xs text-slate-500">{day.date}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-2">
                            {day.sessions.map((session) => (
                              <span
                                key={session.id}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                                  session.isOpen
                                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                                    : 'border-slate-200 bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="font-mono font-medium">
                                  {formatTime(session.checkIn)}
                                </span>
                                <span className="text-slate-400">&rarr;</span>
                                {session.isOpen ? (
                                  <span className="font-semibold text-amber-700">
                                    Open (no check-out)
                                  </span>
                                ) : (
                                  <>
                                    <span className="font-mono font-medium">
                                      {formatTime(session.checkOut)}
                                    </span>
                                    <span className="text-slate-400">
                                      ({formatDurationMinutes(session.durationMinutes)})
                                    </span>
                                  </>
                                )}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center align-top text-slate-600">
                          {day.sessions.length}
                        </td>
                        <td className="px-6 py-4 text-right align-top whitespace-nowrap">
                          <p className="font-semibold text-slate-900">
                            {formatDurationMinutes(day.totalMinutes)}
                          </p>
                          <p className="text-xs text-slate-500">{day.totalHours.toFixed(2)} hrs</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 bg-slate-50">
                    <tr>
                      <td colSpan={3} className="px-6 py-4 text-sm font-bold text-slate-900">
                        Monthly Total ({report.summary.totalDaysWorked}{' '}
                        {report.summary.totalDaysWorked === 1 ? 'day' : 'days'},{' '}
                        {report.summary.totalSessions}{' '}
                        {report.summary.totalSessions === 1 ? 'session' : 'sessions'})
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <p className="text-base font-bold text-slate-900">
                          {formatDurationMinutes(report.summary.totalMinutes)}
                        </p>
                        <p className="text-xs font-medium text-slate-600">
                          {report.summary.totalHours.toFixed(2)} hrs
                        </p>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
