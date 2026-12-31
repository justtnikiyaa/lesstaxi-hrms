'use client';

import Link from 'next/link';
import { AlertCircle, FileBarChart2, Loader2, UserPlus, Users } from 'lucide-react';
import { DailyAttendanceTable } from '@/components/admin/reports/DailyAttendanceTable';
import { ReportFilterBar } from '@/components/admin/reports/ReportFilterBar';
import { ReportSummaryCards } from '@/components/admin/reports/ReportSummaryCards';
import { useToast } from '@/components/ToastProvider';
import { useAttendanceReport } from '@/hooks/useAttendanceReport';
import { downloadMonthlyReportCsv } from '@/lib/reportUtils';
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

export function AttendanceReportViewer({
  employees: initialEmployees,
  initialEmployeeId,
  initialMonth,
  initialYear,
  initialReport,
  initialError = null,
}: AttendanceReportViewerProps) {
  const toast = useToast();
  const {
    employees,
    isLoadingEmployees,
    selectedEmployeeId,
    monthValue,
    report,
    isLoadingReport,
    error,
    selectEmployee,
    selectMonthValue,
    stepMonth,
    resetToCurrentMonth,
    refreshReport,
  } = useAttendanceReport({
    initialEmployees,
    initialEmployeeId,
    initialMonth,
    initialYear,
    initialReport,
    initialError,
  });

  if (!isLoadingEmployees && employees.length === 0) {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review daily check-in/check-out sessions and monthly total hours per employee.
        </p>
      </div>

      <ReportFilterBar
        employees={employees}
        isLoadingEmployees={isLoadingEmployees}
        selectedEmployeeId={selectedEmployeeId}
        monthValue={monthValue}
        isLoadingReport={isLoadingReport}
        canExport={Boolean(report)}
        onEmployeeChange={selectEmployee}
        onMonthChange={selectMonthValue}
        onStepMonth={stepMonth}
        onResetCurrentMonth={resetToCurrentMonth}
        onRefresh={refreshReport}
        onExportCsv={() => {
          if (report) {
            downloadMonthlyReportCsv(report);
            toast.success(
              `Exported attendance-${report.employee.employeeId}-${report.period.monthKey}.csv`,
            );
          }
        }}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoadingReport ? (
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
            Choose an employee and month above to inspect daily check-in/check-out sessions and
            total monthly working hours.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <ReportSummaryCards report={report} />
          <DailyAttendanceTable report={report} />
        </div>
      )}
    </div>
  );
}
