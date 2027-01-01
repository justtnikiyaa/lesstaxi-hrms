'use client';

import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  History,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useAttendanceHistory, type HistoryFilterMode } from '@/hooks/useAttendanceHistory';
import { formatDateKey, formatDurationMinutes, formatTime, getMonthLabel } from '@/lib/dateFormat';
import { getAverageDailyHours } from '@/lib/reportUtils';
import type { AttendanceHistoryData } from '@/types/attendance';

interface AttendanceHistoryViewProps {
  initialHistory: AttendanceHistoryData;
  initialMode: HistoryFilterMode;
  initialYear: number;
  initialMonth: number;
  initialStartDate: string;
  initialEndDate: string;
}

export function AttendanceHistoryView({
  initialHistory,
  initialMode,
  initialYear,
  initialMonth,
  initialStartDate,
  initialEndDate,
}: AttendanceHistoryViewProps) {
  const {
    history,
    filterMode,
    selectedYear,
    selectedMonth,
    monthValue,
    startDate,
    endDate,
    isLoading,
    error,
    setStartDate,
    setEndDate,
    switchMode,
    selectMonthValue,
    stepMonth,
    resetCurrentMonth,
    applyDateRange,
    clearDateRange,
    refresh,
  } = useAttendanceHistory({
    initialHistory,
    initialMode,
    initialYear,
    initialMonth,
    initialStartDate,
    initialEndDate,
  });

  const totalSessions = history.records.reduce((sum, day) => sum + day.sessions.length, 0);
  const avgDailyHours = getAverageDailyHours(history.summary.totalHours, history.summary.totalDays);

  const periodLabel =
    filterMode === 'month'
      ? `${getMonthLabel(selectedMonth)} ${selectedYear}`
      : startDate || endDate
        ? `${startDate || 'Start'} to ${endDate || 'Present'}`
        : 'Recent Records';

  function handleRangeSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyDateRange();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your check-in/check-out sessions and daily working hours by month or date range.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          {/* Filter Mode Switcher */}
          <div>
            <span className="block text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Filter Mode
            </span>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('month')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                  filterMode === 'month'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Month
              </button>
              <button
                type="button"
                onClick={() => switchMode('range')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                  filterMode === 'range'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Date Range
              </button>
            </div>
          </div>

          {/* Active Filter Controls */}
          {filterMode === 'month' ? (
            <div className="flex flex-col gap-1.5 sm:min-w-[300px]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="history-month-picker"
                  className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
                >
                  Select Month
                </label>
                <button
                  type="button"
                  onClick={resetCurrentMonth}
                  className="text-[11px] font-medium text-amber-700 transition hover:text-amber-900 hover:underline"
                >
                  Current month
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="relative flex-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="history-month-picker"
                    type="month"
                    min="2000-01"
                    max="2100-12"
                    value={monthValue}
                    onChange={(e) => selectMonthValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleRangeSubmit}
              className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-end"
            >
              <div className="w-full sm:w-auto">
                <label
                  htmlFor="history-start-date"
                  className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
                >
                  Start Date
                </label>
                <input
                  id="history-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none sm:w-auto"
                />
              </div>
              <div className="w-full sm:w-auto">
                <label
                  htmlFor="history-end-date"
                  className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
                >
                  End Date
                </label>
                <input
                  id="history-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none sm:w-auto"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 sm:flex-none"
                >
                  Apply
                </button>
                {(startDate || endDate) && (
                  <button
                    type="button"
                    onClick={clearDateRange}
                    disabled={isLoading}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:flex-none"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Period Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-5 text-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Total Period Hours
            </span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatDurationMinutes(history.summary.totalMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {history.summary.totalHours.toFixed(2)} hrs &middot; Avg {avgDailyHours} hrs/day
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-2xs ${
            history.summary.overtimeMinutes > 0
              ? 'border-indigo-200 bg-indigo-50/70'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold tracking-wider uppercase ${
                history.summary.overtimeMinutes > 0 ? 'text-indigo-800' : 'text-slate-500'
              }`}
            >
              Overtime (OT) Hours
            </span>
            <Flame
              className={`h-4 w-4 ${
                history.summary.overtimeMinutes > 0 ? 'text-indigo-600' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              history.summary.overtimeMinutes > 0 ? 'text-indigo-950' : 'text-slate-900'
            }`}
          >
            {formatDurationMinutes(history.summary.overtimeMinutes)}
          </p>
          <p
            className={`mt-1 text-xs ${
              history.summary.overtimeMinutes > 0 ? 'text-indigo-700' : 'text-slate-500'
            }`}
          >
            {history.summary.overtimeHours.toFixed(2)} hrs (&gt;
            {history.summary.standardDailyHours}h/day)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Days Worked
            </span>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{history.summary.totalDays}</p>
          <p className="mt-1 text-xs text-slate-500">{periodLabel}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Total Sessions
            </span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalSessions}</p>
          <p className="mt-1 text-xs text-slate-500">Recorded check-in sessions</p>
        </div>
      </section>

      {/* History Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Attendance Records</h2>
          <p className="text-xs text-slate-500">Showing records for {periodLabel}.</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            <span>Loading attendance history...</span>
          </div>
        ) : history.records.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <History className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No attendance records found
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              There are no recorded check-ins for {periodLabel}.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile stacked cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {history.records.map((record) => (
                <div key={record.date} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {formatDateKey(record.date)}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {record.date} &middot; {record.sessions.length}{' '}
                        {record.sessions.length === 1 ? 'session' : 'sessions'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">
                        {formatDurationMinutes(record.totalMinutes)}
                      </p>
                      <p className="text-xs text-slate-500">{record.totalHours.toFixed(2)} hrs</p>
                      {record.overtimeMinutes > 0 && (
                        <span className="mt-1 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                          +{formatDurationMinutes(record.overtimeMinutes)} OT
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {record.sessions.map((session, idx) => (
                      <span
                        key={session.id}
                        className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          session.checkOut === null
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className="rounded bg-white/80 px-1 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/70">
                          #{idx + 1}
                        </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {formatTime(session.checkIn)}
                        </span>
                        <span className="text-slate-400">&rarr;</span>
                        {session.checkOut === null ? (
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
                      </span>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between bg-slate-50 px-4 py-3.5">
                <div>
                  <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                    Period Total
                  </p>
                  <p className="text-xs text-slate-500">
                    {history.summary.totalDays} {history.summary.totalDays === 1 ? 'day' : 'days'},{' '}
                    {totalSessions} {totalSessions === 1 ? 'session' : 'sessions'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-slate-900">
                    {formatDurationMinutes(history.summary.totalMinutes)}
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    {history.summary.totalHours.toFixed(2)} hrs
                    {history.summary.overtimeMinutes > 0 && (
                      <span className="ml-1.5 font-semibold text-indigo-700">
                        (&middot; {formatDurationMinutes(history.summary.overtimeMinutes)} OT)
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
                    <th className="px-6 py-3.5 text-right">
                      OT (&gt;{history.summary.standardDailyHours}h)
                    </th>
                    <th className="px-6 py-3.5 text-right">Daily Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.records.map((record) => (
                    <tr key={record.date} className="transition hover:bg-slate-50/70">
                      <td className="px-6 py-4 align-top whitespace-nowrap">
                        <p className="font-semibold text-slate-900">{formatDateKey(record.date)}</p>
                        <p className="font-mono text-xs text-slate-500">{record.date}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          {record.sessions.map((session, idx) => (
                            <span
                              key={session.id}
                              className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                                session.checkOut === null
                                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                                  : 'border-slate-200 bg-slate-50 text-slate-700'
                              }`}
                            >
                              <span className="rounded bg-white/80 px-1 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/70">
                                #{idx + 1}
                              </span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatTime(session.checkIn)}
                              </span>
                              <span className="text-slate-400">&rarr;</span>
                              {session.checkOut === null ? (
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
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center align-top font-medium text-slate-600">
                        {record.sessions.length}
                      </td>
                      <td className="px-6 py-4 text-right align-top whitespace-nowrap">
                        {record.overtimeMinutes > 0 ? (
                          <div>
                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                              +{formatDurationMinutes(record.overtimeMinutes)}
                            </span>
                            <p className="mt-0.5 text-xs text-indigo-600">
                              {record.overtimeHours.toFixed(2)} hrs
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">0m</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right align-top whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {formatDurationMinutes(record.totalMinutes)}
                        </p>
                        <p className="text-xs text-slate-500">{record.totalHours.toFixed(2)} hrs</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50">
                  <tr>
                    <td colSpan={3} className="px-6 py-4 text-sm font-bold text-slate-900">
                      Period Total ({history.summary.totalDays}{' '}
                      {history.summary.totalDays === 1 ? 'day' : 'days'}, {totalSessions}{' '}
                      {totalSessions === 1 ? 'session' : 'sessions'})
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <p
                        className={`text-sm font-bold ${
                          history.summary.overtimeMinutes > 0 ? 'text-indigo-700' : 'text-slate-500'
                        }`}
                      >
                        {formatDurationMinutes(history.summary.overtimeMinutes)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {history.summary.overtimeHours.toFixed(2)} hrs OT
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <p className="text-base font-bold text-slate-900">
                        {formatDurationMinutes(history.summary.totalMinutes)}
                      </p>
                      <p className="text-xs font-medium text-slate-600">
                        {history.summary.totalHours.toFixed(2)} hrs
                      </p>
                    </td>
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
