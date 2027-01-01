'use client';

import { Calendar, Clock } from 'lucide-react';
import { formatDateKey, formatDurationMinutes, formatTime, getMonthLabel } from '@/lib/dateFormat';
import type { MonthlyAttendanceReportData } from '@/types/report';

interface DailyAttendanceTableProps {
  report: MonthlyAttendanceReportData;
}

export function DailyAttendanceTable({ report }: DailyAttendanceTableProps) {
  const { employee, period, dailyRecords, summary } = report;
  const periodLabel = `${getMonthLabel(period.month)} ${period.year}`;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Daily Attendance Breakdown</h3>
          <p className="text-xs text-slate-500">
            Check-in and check-out times per session and total completed hours for each working day.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>
            Monthly Total:{' '}
            <strong className="font-semibold text-slate-900">
              {formatDurationMinutes(summary.totalMinutes)} ({summary.totalHours.toFixed(2)} hrs)
            </strong>
          </span>
        </div>
      </div>

      {dailyRecords.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-300" />
          <h4 className="mt-3 text-sm font-semibold text-slate-900">
            No attendance records for {periodLabel}
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            {employee.fullName} ({employee.employeeId}) has no recorded check-in sessions during
            this month.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile stacked cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {dailyRecords.map((day) => (
              <div key={day.date} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDateKey(day.date)}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {day.date} &middot; {day.sessions.length}{' '}
                      {day.sessions.length === 1 ? 'session' : 'sessions'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {formatDurationMinutes(day.totalMinutes)}
                    </p>
                    <p className="text-xs text-slate-500">{day.totalHours.toFixed(2)} hrs</p>
                    {day.overtimeMinutes > 0 && (
                      <span className="mt-1 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                        +{formatDurationMinutes(day.overtimeMinutes)} OT
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {day.sessions.map((session, index) => (
                    <div
                      key={session.id}
                      className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                        session.isOpen
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="rounded bg-white/80 px-1 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/70">
                        #{index + 1}
                      </span>
                      <span className="font-mono font-semibold text-slate-900">
                        {formatTime(session.checkIn)}
                      </span>
                      <span className="text-slate-400">&rarr;</span>
                      {session.isOpen ? (
                        <span className="font-semibold text-amber-700">Open</span>
                      ) : (
                        <>
                          <span className="font-mono font-semibold text-slate-900">
                            {formatTime(session.checkOut)}
                          </span>
                          <span className="text-slate-500">
                            ({formatDurationMinutes(session.durationMinutes)})
                          </span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between bg-slate-50 px-4 py-3.5">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                  Monthly Total
                </p>
                <p className="text-xs text-slate-500">
                  {summary.totalDaysWorked} {summary.totalDaysWorked === 1 ? 'day' : 'days'},{' '}
                  {summary.totalSessions} {summary.totalSessions === 1 ? 'session' : 'sessions'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-slate-900">
                  {formatDurationMinutes(summary.totalMinutes)}
                </p>
                <p className="text-xs font-medium text-slate-600">
                  {summary.totalHours.toFixed(2)} hrs
                  {summary.overtimeMinutes > 0 && (
                    <span className="ml-1.5 font-semibold text-indigo-700">
                      (&middot; {formatDurationMinutes(summary.overtimeMinutes)} OT)
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Sessions (Check In &rarr; Check Out)</th>
                  <th className="px-6 py-3.5 text-center">Sessions</th>
                  <th className="px-6 py-3.5 text-right">OT (&gt;{summary.standardDailyHours}h)</th>
                  <th className="px-6 py-3.5 text-right">Total Hours / Day</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dailyRecords.map((day) => (
                  <tr key={day.date} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-4 align-top whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{formatDateKey(day.date)}</p>
                      <p className="font-mono text-xs text-slate-500">{day.date}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        {day.sessions.map((session, index) => (
                          <div
                            key={session.id}
                            className={`mr-2 inline-flex flex-wrap items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                              session.isOpen
                                ? 'border-amber-300 bg-amber-50 text-amber-900'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase ring-1 ring-slate-200/70">
                              #{index + 1}
                            </span>
                            <span className="font-mono font-semibold text-slate-900">
                              {formatTime(session.checkIn)}
                            </span>
                            <span className="text-slate-400">&rarr;</span>
                            {session.isOpen ? (
                              <span className="font-semibold text-amber-700">
                                Open (No Check-Out)
                              </span>
                            ) : (
                              <>
                                <span className="font-mono font-semibold text-slate-900">
                                  {formatTime(session.checkOut)}
                                </span>
                                <span className="text-slate-500">
                                  ({formatDurationMinutes(session.durationMinutes)})
                                </span>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center align-top font-medium text-slate-600">
                      {day.sessions.length}
                    </td>
                    <td className="px-6 py-4 text-right align-top whitespace-nowrap">
                      {day.overtimeMinutes > 0 ? (
                        <div>
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                            +{formatDurationMinutes(day.overtimeMinutes)}
                          </span>
                          <p className="mt-0.5 text-xs text-indigo-600">
                            {day.overtimeHours.toFixed(2)} hrs
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">0m</span>
                      )}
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
                    Monthly Total ({summary.totalDaysWorked}{' '}
                    {summary.totalDaysWorked === 1 ? 'day' : 'days'}, {summary.totalSessions}{' '}
                    {summary.totalSessions === 1 ? 'session' : 'sessions'})
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <p
                      className={`text-sm font-bold ${
                        summary.overtimeMinutes > 0 ? 'text-indigo-700' : 'text-slate-500'
                      }`}
                    >
                      {formatDurationMinutes(summary.overtimeMinutes)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {summary.overtimeHours.toFixed(2)} hrs OT
                    </p>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <p className="text-base font-bold text-slate-900">
                      {formatDurationMinutes(summary.totalMinutes)}
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                      {summary.totalHours.toFixed(2)} hrs
                    </p>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
