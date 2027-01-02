'use client';

import Link from 'next/link';
import { ArrowUpRight, Banknote, BarChart3, Clock, UserCheck, Users } from 'lucide-react';
import { getMonthLabel } from '@/lib/dateFormat';
import { formatCurrency } from '@/lib/reportUtils';
import type { AdminDashboardStatsData } from '@/types/report';

interface DashboardOverviewProps {
  stats: AdminDashboardStatsData | null;
}

export function DashboardOverview({ stats }: DashboardOverviewProps) {
  if (!stats) {
    return null;
  }

  const { workforce, today, month, last7Days, period, todayDate } = stats;
  const periodLabel = `${getMonthLabel(period.month)} ${period.year}`;
  const maxDailyHours = Math.max(8, ...last7Days.map((day) => day.totalHours));
  const total7DayHours = last7Days.reduce((sum, day) => sum + day.totalHours, 0);

  return (
    <section aria-label="Operations Overview" className="space-y-5">
      {/* 4 Live KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Active Workforce */}
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-5 text-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Active Workforce
            </span>
            <Users className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-white">
            {workforce.activeEmployees}{' '}
            <span className="text-sm font-medium text-slate-400">/ {workforce.totalEmployees}</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-300">
            {workforce.inactiveEmployees} deactivated &middot; {workforce.pendingPasswordReset}{' '}
            pending first login
          </p>
        </div>

        {/* Card 2: Attendance Today */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Present Today
            </span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <p className="text-2xl font-bold tracking-tight text-slate-900">{today.presentToday}</p>
            {today.checkedInNow > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {today.checkedInNow} active now
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {today.checkedInNow === 0 ? 'No open check-in sessions' : 'Checked in right now'}{' '}
            &middot; {todayDate}
          </p>
        </div>

        {/* Card 3: Current Month Hours */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Hours ({periodLabel})
            </span>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {month.totalHours.toFixed(2)}{' '}
            <span className="text-sm font-medium text-slate-500">hrs</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Regular {month.regularHours.toFixed(2)}h &middot;{' '}
            <span className={month.overtimeHours > 0 ? 'font-semibold text-amber-800' : ''}>
              OT {month.overtimeHours.toFixed(2)}h
            </span>
          </p>
        </div>

        {/* Card 4: Estimated Monthly Payroll */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Est. Payroll ({periodLabel})
            </span>
            <Banknote className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2.5 truncate text-2xl font-bold tracking-tight text-slate-900">
            {formatCurrency(month.payroll.grossPay, month.payroll.currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Regular {formatCurrency(month.payroll.regularPay, month.payroll.currency)} &middot; OT{' '}
            {formatCurrency(month.payroll.overtimePay, month.payroll.currency)}
          </p>
        </div>
      </div>

      {/* 7-Day Attendance Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Last 7 Days Team Attendance</h2>
              <p className="text-xs text-slate-500">
                Completed team hours per day ({total7DayHours.toFixed(2)} hrs logged across the last
                7 days).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-900" />
              Regular Hours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
              Overtime (OT)
            </span>
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <span>Full Reports</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <div className="relative">
            {/* Subtle horizontal reference grid lines */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-12 flex flex-col justify-between">
              <div className="border-t border-dashed border-slate-100" />
              <div className="border-t border-dashed border-slate-100" />
              <div className="border-t border-slate-200" />
            </div>

            <div className="relative grid grid-cols-7 gap-2 sm:gap-4">
              {last7Days.map((day) => {
                const regularPct = Math.min(100, (day.regularHours / maxDailyHours) * 100);
                const overtimePct = Math.min(
                  100 - regularPct,
                  (day.overtimeHours / maxDailyHours) * 100,
                );
                const isToday = day.date === todayDate;

                return (
                  <div key={day.date} className="flex flex-col items-center">
                    {/* Bar column */}
                    <div
                      className="flex h-36 w-full flex-col items-center justify-end"
                      title={`${day.date}: ${day.totalHours.toFixed(2)}h total (${day.regularHours.toFixed(2)}h regular, ${day.overtimeHours.toFixed(2)}h OT) | ${day.employeesPresent} employee(s)`}
                    >
                      <span className="mb-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                        {day.totalHours > 0 ? `${day.totalHours.toFixed(1)}h` : '0h'}
                      </span>
                      <div className="flex h-28 w-full max-w-10 flex-col justify-end overflow-hidden rounded-t-md bg-slate-100/80">
                        {day.overtimeHours > 0 && (
                          <div
                            style={{ height: `${Math.max(overtimePct, 4)}%` }}
                            className="w-full bg-amber-500 transition-all"
                          />
                        )}
                        {day.regularHours > 0 && (
                          <div
                            style={{ height: `${Math.max(regularPct, 4)}%` }}
                            className="w-full bg-slate-900 transition-all"
                          />
                        )}
                      </div>
                    </div>

                    {/* X-axis labels */}
                    <div className="mt-2 text-center">
                      <p
                        className={`text-xs font-semibold ${
                          isToday ? 'text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {day.label}
                      </p>
                      <p className="text-[11px] text-slate-500">{day.employeesPresent} staff</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
