'use client';

import { BarChart3 } from 'lucide-react';
import { formatCurrency } from '@/lib/reportUtils';
import type { AllEmployeesReportSummaryData, MonthlyAttendanceReportData } from '@/types/report';

interface DailyHoursChartProps {
  report: MonthlyAttendanceReportData;
}

export function DailyHoursChart({ report }: DailyHoursChartProps) {
  const { dailyRecords, summary } = report;

  if (dailyRecords.length === 0) {
    return null;
  }

  const maxHours = Math.max(
    summary.standardDailyHours + 2,
    ...dailyRecords.map((day) => day.totalHours),
  );
  const thresholdBottomPx = Math.round((summary.standardDailyHours / maxHours) * 144 + 22);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Daily Hours Breakdown</h3>
            <p className="text-xs text-slate-500">
              Regular vs. overtime hours across {dailyRecords.length}{' '}
              {dailyRecords.length === 1 ? 'worked day' : 'worked days'}. Dashed line marks the{' '}
              {summary.standardDailyHours}h standard shift.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-900" />
            Regular (&le;{summary.standardDailyHours}h)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
            Overtime (OT)
          </span>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div
          className="relative flex items-end gap-2 sm:gap-3"
          style={{ minWidth: `${Math.max(dailyRecords.length * 44, 320)}px` }}
        >
          {/* Standard 8h threshold guide line */}
          <div
            style={{ bottom: `${thresholdBottomPx}px` }}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-400/80"
          >
            <span className="absolute -top-4 right-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              {summary.standardDailyHours}h std
            </span>
          </div>

          {dailyRecords.map((day) => {
            const regularPct = Math.min(100, (day.regularHours / maxHours) * 100);
            const overtimePct = Math.min(100 - regularPct, (day.overtimeHours / maxHours) * 100);
            const dayNum = day.date.slice(8, 10);

            return (
              <div
                key={day.date}
                className="flex flex-1 flex-col items-center"
                title={`${day.date}: ${day.totalHours.toFixed(2)}h total (${day.regularHours.toFixed(2)}h regular, ${day.overtimeHours.toFixed(2)}h OT)`}
              >
                <span className="mb-1 text-[10px] font-semibold text-slate-600 tabular-nums">
                  {day.totalHours.toFixed(1)}h
                </span>
                <div className="flex h-36 w-full max-w-9 flex-col justify-end overflow-hidden rounded-t-md bg-slate-100">
                  {day.overtimeHours > 0 && (
                    <div
                      style={{ height: `${Math.max(overtimePct, 4)}%` }}
                      className="w-full bg-amber-500"
                    />
                  )}
                  {day.regularHours > 0 && (
                    <div
                      style={{ height: `${Math.max(regularPct, 4)}%` }}
                      className="w-full bg-slate-900"
                    />
                  )}
                </div>
                <span className="mt-1.5 font-mono text-[11px] font-medium text-slate-600">
                  {dayNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface TeamHoursChartProps {
  data: AllEmployeesReportSummaryData;
}

export function TeamHoursChart({ data }: TeamHoursChartProps) {
  const workedEmployees = data.employees
    .filter((item) => item.totalHours > 0)
    .sort((a, b) => b.totalHours - a.totalHours)
    .slice(0, 12);

  if (workedEmployees.length === 0) {
    return null;
  }

  const maxHours = Math.max(1, ...workedEmployees.map((item) => item.totalHours));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Team Hours Comparison</h3>
            <p className="text-xs text-slate-500">
              Regular and overtime hours logged per employee for {data.period.monthKey}.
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
        </div>
      </div>

      <div className="mt-5 space-y-3.5">
        {workedEmployees.map((item) => {
          const regularWidth = Math.min(100, (item.regularHours / maxHours) * 100);
          const overtimeWidth = Math.min(100 - regularWidth, (item.overtimeHours / maxHours) * 100);

          return (
            <div key={item.employee.id} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{item.employee.fullName}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                    {item.employee.employeeId}
                  </span>
                  <span className="hidden text-slate-500 sm:inline">
                    {item.employee.department}
                  </span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="font-semibold text-slate-900">
                    {item.totalHours.toFixed(2)}h
                  </span>
                  {item.overtimeHours > 0 && (
                    <span className="font-medium text-amber-800">
                      (+{item.overtimeHours.toFixed(2)}h OT)
                    </span>
                  )}
                  {item.salary.grossPay > 0 && (
                    <span className="hidden text-slate-500 sm:inline">
                      {formatCurrency(item.salary.grossPay, item.salary.currency)}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-md bg-slate-100">
                {item.regularHours > 0 && (
                  <div
                    style={{ width: `${Math.max(regularWidth, 2)}%` }}
                    className="h-full bg-slate-900"
                    title={`Regular: ${item.regularHours.toFixed(2)} hrs`}
                  />
                )}
                {item.overtimeHours > 0 && (
                  <div
                    style={{ width: `${Math.max(overtimeWidth, 2)}%` }}
                    className="h-full bg-amber-500"
                    title={`Overtime: ${item.overtimeHours.toFixed(2)} hrs`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
