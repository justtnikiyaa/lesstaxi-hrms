'use client';

import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Clock,
  FileSpreadsheet,
  FileText,
  Flame,
  Loader2,
  Users,
} from 'lucide-react';
import { formatDurationMinutes, getMonthLabel } from '@/lib/dateFormat';
import { formatCurrency } from '@/lib/reportUtils';
import type { AllEmployeesReportSummaryData } from '@/types/report';

interface AllEmployeesReportTableProps {
  data: AllEmployeesReportSummaryData;
  isExporting: boolean;
  isExportingPdf: boolean;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onSelectEmployee: (employeeId: string) => void;
}

export function AllEmployeesReportTable({
  data,
  isExporting,
  isExportingPdf,
  onExportExcel,
  onExportPdf,
  onSelectEmployee,
}: AllEmployeesReportTableProps) {
  const { period, standardDailyHours, employees, totals } = data;
  const periodLabel = `${getMonthLabel(period.month)} ${period.year}`;
  const hasOvertime = totals.overtimeMinutes > 0;

  return (
    <div className="space-y-6">
      {/* Company-wide Summary KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-5 text-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Total Team Hours
            </span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatDurationMinutes(totals.totalMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {totals.totalHours.toFixed(2)} hrs &middot; Regular {totals.regularHours.toFixed(2)} hrs
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-2xs ${
            hasOvertime ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                hasOvertime ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              Total OT Hours
            </span>
            <Flame className={`h-4 w-4 ${hasOvertime ? 'text-amber-600' : 'text-slate-400'}`} />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              hasOvertime ? 'text-amber-950' : 'text-slate-900'
            }`}
          >
            {formatDurationMinutes(totals.overtimeMinutes)}
          </p>
          <p className={`mt-1 text-xs ${hasOvertime ? 'text-amber-800' : 'text-slate-500'}`}>
            {totals.overtimeHours.toFixed(2)} hrs (&gt;{standardDailyHours}h/day)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Employees Tracked
            </span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totals.employeesWithAttendance}{' '}
            <span className="text-sm font-medium text-slate-400">/ {totals.totalEmployees}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totals.totalDaysWorked} total days &middot; {totals.totalSessions} sessions
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-2xs ${
            totals.openSessionsCount > 0
              ? 'border-amber-300 bg-amber-50'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                totals.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              Open Sessions
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                totals.openSessionsCount > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              totals.openSessionsCount > 0 ? 'text-amber-900' : 'text-slate-900'
            }`}
          >
            {totals.openSessionsCount}
          </p>
          <p
            className={`mt-1 text-xs ${
              totals.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
            }`}
          >
            {totals.openSessionsCount > 0
              ? 'Unclosed check-ins across team'
              : 'All team sessions closed'}
          </p>
        </div>
      </section>

      {/* Team Basic Payroll Summary Strip */}
      {totals.payroll && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-600/20">
              <Banknote className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Team Basic Payroll Estimate ({periodLabel})
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated from employee hourly rates with {totals.payroll.overtimeMultiplier}x
                overtime multiplier.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Total Regular Pay
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                {formatCurrency(totals.payroll.regularPay, totals.payroll.currency)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Total Overtime Pay ({totals.payroll.overtimeMultiplier}x)
              </p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  totals.payroll.overtimePay > 0 ? 'text-amber-800' : 'text-slate-900'
                }`}
              >
                {formatCurrency(totals.payroll.overtimePay, totals.payroll.currency)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-900 bg-slate-900 p-3.5 text-white">
              <p className="text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
                Estimated Team Gross Pay
              </p>
              <p className="mt-1 text-lg font-bold text-white tabular-nums">
                {formatCurrency(totals.payroll.grossPay, totals.payroll.currency)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* All Employees Summary Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All Employees Attendance: {periodLabel}
            </h2>
            <p className="text-xs text-slate-500">
              Export as multi-sheet Excel (.xlsx) or print-ready PDF summary report.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExportingPdf || employees.length === 0}
              onClick={onExportPdf}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4 text-red-600" />
              )}
              <span>{isExportingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              disabled={isExporting || employees.length === 0}
              onClick={onExportExcel}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              <span>{isExporting ? 'Generating Excel...' : 'Download Excel (.xlsx)'}</span>
            </button>
          </div>
        </div>

        {employees.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No employees match this filter
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Try switching the employee status filter to &ldquo;All&rdquo;.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {employees.map((item) => (
                <div key={item.employee.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.employee.fullName}
                        </p>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                          {item.employee.employeeId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.employee.department} &middot; {item.employee.designation}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.employee.isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                      }`}
                    >
                      {item.employee.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-slate-500">Days</p>
                      <p className="mt-0.5 font-bold text-slate-900">{item.daysWorked}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">OT Hours</p>
                      <p
                        className={`mt-0.5 font-bold ${
                          item.overtimeMinutes > 0 ? 'text-amber-800' : 'text-slate-700'
                        }`}
                      >
                        {item.overtimeHours.toFixed(2)}h
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total</p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {item.totalHours.toFixed(2)}h
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Est. Gross</p>
                      <p className="mt-0.5 font-bold text-slate-900 tabular-nums">
                        {item.salary.hourlyRate > 0
                          ? formatCurrency(item.salary.grossPay, item.salary.currency)
                          : '-'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectEmployee(item.employee.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span>View Daily Breakdown</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5 text-center">Days</th>
                    <th className="px-5 py-3.5 text-center">Sessions</th>
                    <th className="px-5 py-3.5 text-right">Regular</th>
                    <th className="px-5 py-3.5 text-right">OT (&gt;{standardDailyHours}h)</th>
                    <th className="px-5 py-3.5 text-right">Total Hours</th>
                    <th className="px-5 py-3.5 text-right">Est. Gross</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((item) => (
                    <tr key={item.employee.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.employee.fullName}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            {item.employee.employeeId}
                          </span>
                          {!item.employee.isActive && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{item.employee.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        <p>{item.employee.department}</p>
                        <p className="text-xs text-slate-500">{item.employee.designation}</p>
                      </td>
                      <td className="px-5 py-3.5 text-center font-medium text-slate-700">
                        {item.daysWorked}
                      </td>
                      <td className="px-5 py-3.5 text-center text-slate-700">
                        <span>{item.totalSessions}</span>
                        {item.openSessionsCount > 0 && (
                          <span className="ml-1.5 inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                            {item.openSessionsCount} open
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap text-slate-700">
                        {item.regularHours.toFixed(2)} hrs
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {item.overtimeMinutes > 0 ? (
                          <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
                            +{formatDurationMinutes(item.overtimeMinutes)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">0m</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {formatDurationMinutes(item.totalMinutes)}
                        </p>
                        <p className="text-xs text-slate-500">{item.totalHours.toFixed(2)} hrs</p>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                        {item.salary.hourlyRate > 0 ? (
                          <>
                            <p className="font-semibold text-slate-900">
                              {formatCurrency(item.salary.grossPay, item.salary.currency)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatCurrency(item.salary.hourlyRate, item.salary.currency)}/hr
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">Rate not set</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectEmployee(item.employee.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          <span>View</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50">
                  <tr>
                    <td colSpan={2} className="px-5 py-4 text-sm font-bold text-slate-900">
                      Grand Total ({totals.totalEmployees}{' '}
                      {totals.totalEmployees === 1 ? 'employee' : 'employees'})
                    </td>
                    <td className="px-5 py-4 text-center text-sm font-bold text-slate-900">
                      {totals.totalDaysWorked}
                    </td>
                    <td className="px-5 py-4 text-center text-sm font-bold text-slate-900">
                      {totals.totalSessions}
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-bold whitespace-nowrap text-slate-900">
                      {totals.regularHours.toFixed(2)} hrs
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <p
                        className={`text-sm font-bold ${
                          totals.overtimeMinutes > 0 ? 'text-amber-800' : 'text-slate-500'
                        }`}
                      >
                        {formatDurationMinutes(totals.overtimeMinutes)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {totals.overtimeHours.toFixed(2)} hrs
                      </p>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <p className="text-base font-bold text-slate-900">
                        {formatDurationMinutes(totals.totalMinutes)}
                      </p>
                      <p className="text-xs font-medium text-slate-600">
                        {totals.totalHours.toFixed(2)} hrs
                      </p>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap tabular-nums">
                      <p className="text-sm font-bold text-slate-900">
                        {formatCurrency(totals.payroll.grossPay, totals.payroll.currency)}
                      </p>
                      <p className="text-xs text-slate-500">Est. Gross</p>
                    </td>
                    <td className="px-5 py-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
