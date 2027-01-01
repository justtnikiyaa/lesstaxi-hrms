'use client';

import Link from 'next/link';
import { AlertTriangle, Calendar, Clock, ExternalLink, Flame } from 'lucide-react';
import { formatDurationMinutes, getMonthLabel } from '@/lib/dateFormat';
import { getAverageDailyHours } from '@/lib/reportUtils';
import type { MonthlyAttendanceReportData } from '@/types/report';

interface ReportSummaryCardsProps {
  report: MonthlyAttendanceReportData;
}

export function ReportSummaryCards({ report }: ReportSummaryCardsProps) {
  const { employee, period, summary } = report;

  const initials = employee.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const periodLabel = `${getMonthLabel(period.month)} ${period.year}`;
  const avgDailyHours = getAverageDailyHours(summary.totalHours, summary.totalDaysWorked);
  const hasOvertime = summary.overtimeMinutes > 0;

  return (
    <div className="space-y-4">
      {/* Employee Info Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-amber-400">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{employee.fullName}</h2>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {employee.employeeId}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    employee.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                  }`}
                >
                  {employee.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">
                {employee.designation} &middot; {employee.department} &middot; {employee.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
              {periodLabel} ({period.startDate} &ndash; {period.endDate})
            </div>
            <Link
              href={`/admin/employees/${employee.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <span>Profile</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Cards — Total Monthly Hours & Overtime (OT) highlighted */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-5 text-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Total Monthly Hours
            </span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {formatDurationMinutes(summary.totalMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {summary.totalHours.toFixed(2)} hrs &middot; Regular {summary.regularHours.toFixed(2)}{' '}
            hrs &middot; Avg {avgDailyHours}/day
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-2xs ${
            hasOvertime ? 'border-indigo-200 bg-indigo-50/70' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                hasOvertime ? 'text-indigo-800' : 'text-slate-500'
              }`}
            >
              Overtime (OT) Hours
            </span>
            <Flame className={`h-4 w-4 ${hasOvertime ? 'text-indigo-600' : 'text-slate-400'}`} />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              hasOvertime ? 'text-indigo-950' : 'text-slate-900'
            }`}
          >
            {formatDurationMinutes(summary.overtimeMinutes)}
          </p>
          <p className={`mt-1 text-xs ${hasOvertime ? 'text-indigo-700' : 'text-slate-500'}`}>
            {summary.overtimeHours.toFixed(2)} hrs (&gt;{summary.standardDailyHours}h/day)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Days &amp; Sessions
            </span>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.totalDaysWorked}{' '}
            <span className="text-sm font-medium text-slate-500">
              {summary.totalDaysWorked === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalSessions} {summary.totalSessions === 1 ? 'session' : 'sessions'} in{' '}
            {periodLabel}
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-2xs ${
            summary.openSessionsCount > 0
              ? 'border-amber-300 bg-amber-50'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                summary.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              Open Sessions
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                summary.openSessionsCount > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              summary.openSessionsCount > 0 ? 'text-amber-900' : 'text-slate-900'
            }`}
          >
            {summary.openSessionsCount}
          </p>
          <p
            className={`mt-1 text-xs ${
              summary.openSessionsCount > 0 ? 'text-amber-800' : 'text-slate-500'
            }`}
          >
            {summary.openSessionsCount > 0
              ? 'Missing check-out (excluded from total)'
              : 'All sessions closed'}
          </p>
        </div>
      </section>
    </div>
  );
}
