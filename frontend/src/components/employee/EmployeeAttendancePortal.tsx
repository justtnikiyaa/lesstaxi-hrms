'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Timer,
  X,
} from 'lucide-react';
import {
  APP_TIMEZONE,
  MONTH_OPTIONS,
  formatDateKey,
  formatDurationMinutes,
  formatElapsedSince,
  formatTime,
  getMonthLabel,
} from '@/lib/dateFormat';
import type {
  AttendanceActionData,
  AttendanceDay,
  AttendanceHistoryData,
} from '@/types/attendance';
import type { ApiErrorResponse, ApiSuccessResponse, AuthUser } from '@/types/auth';

interface EmployeeAttendancePortalProps {
  user: AuthUser;
  initialToday: AttendanceDay;
  initialHistory: AttendanceHistoryData;
  initialYear: number;
  initialMonth: number;
}

type FilterMode = 'month' | 'range';

let clockNow = Date.now();
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (!clockTimer) {
    clockNow = Date.now();
    clockTimer = setInterval(() => {
      clockNow = Date.now();
      clockListeners.forEach((cb) => cb());
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClientClockSnapshot(): number {
  return clockNow;
}

function getServerClockSnapshot(): number | null {
  return null;
}

function buildYearOptions(currentYear: number): number[] {
  const startYear = Math.min(2024, currentYear - 2);
  const years: number[] = [];
  for (let y = currentYear + 1; y >= startYear; y -= 1) {
    years.push(y);
  }
  return years;
}

export function EmployeeAttendancePortal({
  user,
  initialToday,
  initialHistory,
  initialYear,
  initialMonth,
}: EmployeeAttendancePortalProps) {
  const [today, setToday] = useState<AttendanceDay>(initialToday);
  const [history, setHistory] = useState<AttendanceHistoryData>(initialHistory);

  const [filterMode, setFilterMode] = useState<FilterMode>('month');
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const nowMs = useSyncExternalStore(
    subscribeClock,
    getClientClockSnapshot,
    getServerClockSnapshot,
  );
  const [isMutating, setIsMutating] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const yearOptions = buildYearOptions(initialYear);

  const fetchHistory = useCallback(
    async (opts: { mode: FilterMode; year: number; month: number; start: string; end: string }) => {
      setIsLoadingHistory(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (opts.mode === 'month') {
          const monthKey = `${opts.year}-${String(opts.month).padStart(2, '0')}`;
          params.set('month', monthKey);
          params.set('limit', '31');
        } else {
          if (opts.start) params.set('startDate', opts.start);
          if (opts.end) params.set('endDate', opts.end);
          params.set('limit', '60');
        }

        const res = await fetch(`/api/attendance/history?${params.toString()}`, {
          cache: 'no-store',
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<AttendanceHistoryData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          setError(!payload.success ? payload.error.message : 'Failed to load attendance history.');
          return;
        }

        setHistory(payload.data);
      } catch {
        setError('Unable to reach the server to load attendance history.');
      } finally {
        setIsLoadingHistory(false);
      }
    },
    [],
  );

  async function handleAttendanceAction(action: 'check-in' | 'check-out') {
    setIsMutating(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/attendance/${action}`, { method: 'POST' });
      const payload = (await res.json()) as
        ApiSuccessResponse<AttendanceActionData> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        setError(
          !payload.success
            ? payload.error.message
            : `Failed to ${action === 'check-in' ? 'check in' : 'check out'}.`,
        );
        return;
      }

      setToday(payload.data.attendance);
      const timeStamp =
        action === 'check-in'
          ? formatTime(payload.data.session.checkIn)
          : formatTime(payload.data.session.checkOut);
      setFeedback(
        action === 'check-in'
          ? `Checked in successfully at ${timeStamp}.`
          : `Checked out successfully at ${timeStamp}.`,
      );

      await fetchHistory({
        mode: filterMode,
        year: selectedYear,
        month: selectedMonth,
        start: startDate,
        end: endDate,
      });
    } catch {
      setError('Network error while recording attendance. Please try again.');
    } finally {
      setIsMutating(false);
    }
  }

  function handleMonthChange(nextMonth: number, nextYear: number) {
    setSelectedMonth(nextMonth);
    setSelectedYear(nextYear);
    void fetchHistory({
      mode: 'month',
      year: nextYear,
      month: nextMonth,
      start: startDate,
      end: endDate,
    });
  }

  function handleModeSwitch(mode: FilterMode) {
    setFilterMode(mode);
    if (mode === 'month') {
      void fetchHistory({
        mode: 'month',
        year: selectedYear,
        month: selectedMonth,
        start: startDate,
        end: endDate,
      });
    }
  }

  function handleRangeApply(e: React.FormEvent) {
    e.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setError('Start date cannot be after end date.');
      return;
    }
    void fetchHistory({
      mode: 'range',
      year: selectedYear,
      month: selectedMonth,
      start: startDate,
      end: endDate,
    });
  }

  const liveClock =
    nowMs !== null
      ? new Intl.DateTimeFormat('en-US', {
          timeZone: APP_TIMEZONE,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date(nowMs))
      : '--:--:--';

  const periodLabel =
    filterMode === 'month'
      ? `${getMonthLabel(selectedMonth)} ${selectedYear}`
      : startDate || endDate
        ? `${startDate || 'Start'} to ${endDate || 'Present'}`
        : 'Recent Records';

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="text-emerald-600 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-red-500 hover:text-red-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Check-In / Check-Out Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="bg-slate-900 px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                  {user.employeeId}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    today.isCheckedIn
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
                      : 'bg-slate-700/80 text-slate-300 ring-1 ring-slate-600'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      today.isCheckedIn ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {today.isCheckedIn ? 'Currently Checked In' : 'Not Checked In'}
                </span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight">Welcome, {user.fullName}</h2>
              <p className="text-sm text-slate-300">
                {user.designation} &middot; {user.department}
              </p>
            </div>

            {/* Live Clock & Primary Action */}
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center md:flex-col md:items-end lg:flex-row lg:items-center">
              <div className="rounded-xl bg-slate-800/90 px-4 py-3 ring-1 ring-slate-700">
                <p className="text-xs font-medium text-slate-400">{formatDateKey(today.date)}</p>
                <p className="mt-0.5 font-mono text-xl font-bold tracking-tight text-white">
                  {liveClock}
                </p>
                <p className="text-[11px] text-slate-400">{APP_TIMEZONE}</p>
              </div>

              {today.isCheckedIn ? (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAttendanceAction('check-out')}
                  className="inline-flex min-w-[168px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isMutating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  <span>{isMutating ? 'Recording...' : 'Check Out'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAttendanceAction('check-in')}
                  className="inline-flex min-w-[168px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isMutating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>
                    {isMutating
                      ? 'Recording...'
                      : today.sessions.length > 0
                        ? 'Check In Again'
                        : 'Check In'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {today.isCheckedIn && today.activeSession && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm ring-1 ring-emerald-400/25">
              <div className="flex items-center gap-2 text-emerald-200">
                <Timer className="h-4 w-4 text-emerald-400" />
                <span>
                  Active session started at{' '}
                  <strong className="font-semibold text-white">
                    {formatTime(today.activeSession.checkIn)}
                  </strong>
                </span>
              </div>
              <span className="font-mono text-sm font-semibold text-emerald-300">
                Elapsed:{' '}
                {nowMs !== null
                  ? formatElapsedSince(today.activeSession.checkIn, nowMs)
                  : '--:--:--'}
              </span>
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Today&apos;s Sessions
              </span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{today.sessions.length}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {today.isCheckedIn ? '1 active session' : 'All sessions closed'}
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Today&apos;s Completed
              </span>
              <Timer className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatDurationMinutes(today.totalMinutes)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {today.totalHours.toFixed(2)} hrs{today.isCheckedIn ? ' (excludes open session)' : ''}
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Days Worked
              </span>
              <Calendar className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{history.summary.totalDays}</p>
            <p className="mt-0.5 text-xs text-slate-500">{periodLabel}</p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
                Period Hours
              </span>
              <History className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatDurationMinutes(history.summary.totalMinutes)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {history.summary.totalHours.toFixed(2)} hrs total
            </p>
          </div>
        </div>
      </section>

      {/* Today's Sessions List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Today&apos;s Sessions</h3>
            <p className="text-xs text-slate-500">
              {formatDateKey(today.date)} ({today.date}) &middot; Multiple check-ins per day are
              supported.
            </p>
          </div>
          {today.sessions.length > 0 && (
            <span className="text-xs font-medium text-slate-600">
              Completed total:{' '}
              <strong className="font-semibold text-slate-900">
                {formatDurationMinutes(today.totalMinutes)}
              </strong>
            </span>
          )}
        </div>

        {today.sessions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-8 text-center">
            <Clock className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">No sessions recorded today</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Click <strong>Check In</strong> above to start your first work session.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Check In</th>
                  <th className="px-4 py-3">Check Out</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {today.sessions.map((session, idx) => {
                  const isOpen = session.checkOut === null;
                  return (
                    <tr key={session.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium text-slate-700">Session #{idx + 1}</td>
                      <td className="px-4 py-3 font-mono text-slate-900">
                        {formatTime(session.checkIn)}
                      </td>
                      <td className="px-4 py-3">
                        {isOpen ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="font-mono text-slate-900">
                            {formatTime(session.checkOut)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700">
                        {isOpen
                          ? nowMs !== null
                            ? formatElapsedSince(session.checkIn, nowMs)
                            : 'In progress'
                          : formatDurationMinutes(session.durationMinutes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Attendance History Section */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Attendance History</h3>
            <p className="text-xs text-slate-500">
              Review your past check-in sessions and daily working hours.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleModeSwitch('month')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === 'month'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Month
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('range')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === 'range'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Date Range
              </button>
            </div>

            {filterMode === 'month' ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select month"
                  value={selectedMonth}
                  onChange={(e) => handleMonthChange(Number(e.target.value), selectedYear)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Select year"
                  value={selectedYear}
                  onChange={(e) => handleMonthChange(selectedMonth, Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <form onSubmit={handleRangeApply} className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Start date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Apply
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() =>
                void fetchHistory({
                  mode: filterMode,
                  year: selectedYear,
                  month: selectedMonth,
                  start: startDate,
                  end: endDate,
                })
              }
              disabled={isLoadingHistory}
              aria-label="Refresh attendance history"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {isLoadingHistory ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading attendance history...</span>
          </div>
        ) : history.records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <History className="mx-auto h-10 w-10 text-slate-300" />
            <h4 className="mt-3 text-sm font-semibold text-slate-900">
              No attendance records found
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              There are no check-ins recorded for {periodLabel}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Sessions</th>
                  <th className="px-6 py-3.5 text-center">Count</th>
                  <th className="px-6 py-3.5 text-right">Daily Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.records.map((record) => (
                  <tr key={record.date} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 align-top whitespace-nowrap">
                      <p className="font-semibold text-slate-900">{formatDateKey(record.date)}</p>
                      <p className="font-mono text-xs text-slate-500">{record.date}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {record.sessions.map((s) => (
                          <span
                            key={s.id}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                              s.checkOut === null
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="font-mono font-medium">{formatTime(s.checkIn)}</span>
                            <span className="text-slate-400">&rarr;</span>
                            {s.checkOut === null ? (
                              <span className="font-semibold text-amber-700">Open</span>
                            ) : (
                              <>
                                <span className="font-mono font-medium">
                                  {formatTime(s.checkOut)}
                                </span>
                                <span className="text-slate-400">
                                  ({formatDurationMinutes(s.durationMinutes)})
                                </span>
                              </>
                            )}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center align-top text-slate-600">
                      {record.sessions.length}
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
              <tfoot className="border-t border-slate-200 bg-slate-50/80">
                <tr>
                  <td colSpan={3} className="px-6 py-3.5 text-sm font-semibold text-slate-700">
                    Period Total ({history.summary.totalDays}{' '}
                    {history.summary.totalDays === 1 ? 'day' : 'days'})
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {formatDurationMinutes(history.summary.totalMinutes)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {history.summary.totalHours.toFixed(2)} hrs
                    </p>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
