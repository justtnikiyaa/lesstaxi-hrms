'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AllEmployeesReportTable } from '@/components/admin/reports/AllEmployeesReportTable';
import { DailyHoursChart, TeamHoursChart } from '@/components/admin/reports/AttendanceCharts';
import { DailyAttendanceTable } from '@/components/admin/reports/DailyAttendanceTable';
import { ReportFilterBar } from '@/components/admin/reports/ReportFilterBar';
import { ReportSummaryCards } from '@/components/admin/reports/ReportSummaryCards';
import { useToast } from '@/components/ToastProvider';
import { useAttendanceReport } from '@/hooks/useAttendanceReport';
import { getApiErrorMessage } from '@/lib/apiError';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { downloadMonthlyReportCsv, parseMonthValue, shiftMonth } from '@/lib/reportUtils';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee } from '@/types/employee';
import type { AllEmployeesReportSummaryData, MonthlyAttendanceReportData } from '@/types/report';

interface AttendanceReportViewerProps {
  employees: Employee[];
  initialEmployeeId: string;
  initialMonth: number;
  initialYear: number;
  initialReport: MonthlyAttendanceReportData | null;
  initialError?: string | null;
}

type ReportScope = 'single' | 'all';
type EmployeeStatusFilter = 'all' | 'active' | 'inactive';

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
    selectedMonth,
    selectedYear,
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

  const [scope, setScope] = useState<ReportScope>('single');
  const [statusFilter, setStatusFilter] = useState<EmployeeStatusFilter>('all');
  const [allSummary, setAllSummary] = useState<AllEmployeesReportSummaryData | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [allError, setAllError] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingSinglePdf, setIsExportingSinglePdf] = useState(false);
  const [isExportingAllPdf, setIsExportingAllPdf] = useState(false);

  const allAbortRef = useRef<AbortController | null>(null);

  const fetchAllSummary = useCallback(
    async (month: number, year: number, status: EmployeeStatusFilter) => {
      allAbortRef.current?.abort();
      const controller = new AbortController();
      allAbortRef.current = controller;

      setIsLoadingAll(true);
      setAllError(null);

      try {
        const params = new URLSearchParams({
          month: String(month),
          year: String(year),
          status,
        });
        const res = await fetch(`/api/reports/attendance/summary?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<AllEmployeesReportSummaryData> | ApiErrorResponse;

        if (controller.signal.aborted) return;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to load all-employees attendance summary.')
            : 'Failed to load all-employees attendance summary.';
          setAllSummary(null);
          setAllError(message);
          toast.error(message);
          return;
        }

        setAllSummary(payload.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = 'Unable to reach the server to load the all-employees summary.';
        setAllError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingAll(false);
        }
      }
    },
    [toast],
  );

  useEffect(() => {
    return () => {
      allAbortRef.current?.abort();
    };
  }, []);

  function handleScopeChange(nextScope: ReportScope) {
    setScope(nextScope);
    if (nextScope === 'all') {
      void fetchAllSummary(selectedMonth, selectedYear, statusFilter);
    }
  }

  function handleStatusFilterChange(nextStatus: EmployeeStatusFilter) {
    setStatusFilter(nextStatus);
    void fetchAllSummary(selectedMonth, selectedYear, nextStatus);
  }

  function handleAllMonthValueChange(value: string) {
    selectMonthValue(value);
    const parsed = parseMonthValue(value);
    if (parsed) {
      void fetchAllSummary(parsed.month, parsed.year, statusFilter);
    }
  }

  function handleAllStepMonth(deltaMonths: number) {
    stepMonth(deltaMonths);
    const next = shiftMonth(selectedYear, selectedMonth, deltaMonths);
    void fetchAllSummary(next.month, next.year, statusFilter);
  }

  function handleAllResetCurrentMonth() {
    resetToCurrentMonth();
    const current = getCurrentPeriod();
    void fetchAllSummary(current.month, current.year, statusFilter);
  }

  async function handleExportAllExcel() {
    setIsExportingExcel(true);
    try {
      const params = new URLSearchParams({
        month: String(selectedMonth),
        year: String(selectedYear),
        status: scope === 'all' ? statusFilter : 'all',
      });
      const res = await fetch(`/api/reports/attendance/export?${params.toString()}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        let message = 'Unable to export Excel report.';
        if (contentType.includes('application/json')) {
          const payload = (await res.json()) as ApiErrorResponse;
          message = getApiErrorMessage(payload, message);
        }
        toast.error(message);
        return;
      }

      const blob = await res.blob();
      const filename = `lesstaxi-attendance-${monthValue}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${filename}`);
    } catch {
      toast.error('Network error while generating the Excel report.');
    } finally {
      setIsExportingExcel(false);
    }
  }

  async function handleExportSinglePdf() {
    if (!report) return;
    setIsExportingSinglePdf(true);
    try {
      const params = new URLSearchParams({
        employeeId: report.employee.id,
        month: String(report.period.month),
        year: String(report.period.year),
      });
      const res = await fetch(`/api/reports/attendance/pdf?${params.toString()}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        let message = 'Unable to export PDF report.';
        if (contentType.includes('application/json')) {
          const payload = (await res.json()) as ApiErrorResponse;
          message = getApiErrorMessage(payload, message);
        }
        toast.error(message);
        return;
      }

      const blob = await res.blob();
      const filename = `attendance-${report.employee.employeeId}-${report.period.monthKey}.pdf`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${filename}`);
    } catch {
      toast.error('Network error while generating the PDF report.');
    } finally {
      setIsExportingSinglePdf(false);
    }
  }

  async function handleExportAllPdf() {
    setIsExportingAllPdf(true);
    try {
      const params = new URLSearchParams({
        month: String(selectedMonth),
        year: String(selectedYear),
        status: scope === 'all' ? statusFilter : 'all',
      });
      const res = await fetch(`/api/reports/attendance/export-pdf?${params.toString()}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        const contentType = res.headers.get('content-type') ?? '';
        let message = 'Unable to export all-employees PDF report.';
        if (contentType.includes('application/json')) {
          const payload = (await res.json()) as ApiErrorResponse;
          message = getApiErrorMessage(payload, message);
        }
        toast.error(message);
        return;
      }

      const blob = await res.blob();
      const filename = `lesstaxi-attendance-${monthValue}.pdf`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${filename}`);
    } catch {
      toast.error('Network error while generating the PDF report.');
    } finally {
      setIsExportingAllPdf(false);
    }
  }

  function handleDrillDownToEmployee(employeeId: string) {
    setScope('single');
    selectEmployee(employeeId);
  }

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
      {/* Page Header + All-Employees Exports */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review daily sessions, overtime, basic salary estimates, and export PDF, CSV, or Excel
            reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExportingAllPdf}
            onClick={() => void handleExportAllPdf()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExportingAllPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 text-red-600" />
            )}
            <span>{isExportingAllPdf ? 'Exporting PDF...' : 'Export All (PDF)'}</span>
          </button>

          <button
            type="button"
            disabled={isExportingExcel}
            onClick={() => void handleExportAllExcel()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExportingExcel ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            <span>{isExportingExcel ? 'Exporting Excel...' : 'Export All (Excel)'}</span>
          </button>
        </div>
      </div>

      {/* Report Scope Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 sm:inline-flex">
        <button
          type="button"
          onClick={() => handleScopeChange('single')}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            scope === 'single'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="h-4 w-4" />
          <span>Single Employee</span>
        </button>
        <button
          type="button"
          onClick={() => handleScopeChange('all')}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            scope === 'all'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>All Employees</span>
        </button>
      </div>

      {scope === 'single' ? (
        <>
          <ReportFilterBar
            employees={employees}
            isLoadingEmployees={isLoadingEmployees}
            selectedEmployeeId={selectedEmployeeId}
            monthValue={monthValue}
            isLoadingReport={isLoadingReport}
            isExportingPdf={isExportingSinglePdf}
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
            onExportPdf={() => void handleExportSinglePdf()}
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
              <DailyHoursChart report={report} />
              <DailyAttendanceTable report={report} />
            </div>
          )}
        </>
      ) : (
        <>
          {/* All Employees Filter Bar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
              {/* Month Picker */}
              <div className="lg:col-span-5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="all-report-month-picker"
                    className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
                  >
                    Month
                  </label>
                  <button
                    type="button"
                    onClick={handleAllResetCurrentMonth}
                    className="text-[11px] font-medium text-amber-700 transition hover:text-amber-900 hover:underline"
                  >
                    Current month
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAllStepMonth(-1)}
                    aria-label="Previous month"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="relative flex-1">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="all-report-month-picker"
                      type="month"
                      min="2000-01"
                      max="2100-12"
                      value={monthValue}
                      onChange={(e) => handleAllMonthValueChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAllStepMonth(1)}
                    aria-label="Next month"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Status Filter */}
              <div className="lg:col-span-4">
                <span className="block text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Employee Status
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['all', 'active', 'inactive'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handleStatusFilterChange(tab)}
                      className={`rounded-md px-3 py-1.5 text-center text-xs font-medium capitalize transition ${
                        statusFilter === tab
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Refresh */}
              <div className="flex items-center justify-end gap-2 lg:col-span-3">
                <button
                  type="button"
                  disabled={isLoadingAll}
                  onClick={() => void fetchAllSummary(selectedMonth, selectedYear, statusFilter)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 lg:w-auto"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoadingAll ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </section>

          {allError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{allError}</span>
            </div>
          )}

          {isLoadingAll || !allSummary ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-20 text-sm text-slate-500 shadow-2xs">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              <span>Loading all-employees attendance summary...</span>
            </div>
          ) : (
            <div className="space-y-6">
              <TeamHoursChart data={allSummary} />
              <AllEmployeesReportTable
                data={allSummary}
                isExporting={isExportingExcel}
                isExportingPdf={isExportingAllPdf}
                onExportExcel={() => void handleExportAllExcel()}
                onExportPdf={() => void handleExportAllPdf()}
                onSelectEmployee={handleDrillDownToEmployee}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
