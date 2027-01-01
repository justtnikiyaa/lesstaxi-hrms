'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  LogIn,
  LogOut,
  Timer,
  X,
} from 'lucide-react';
import { TodaySessionsCard } from '@/components/employee/TodaySessionsCard';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useTodayAttendance } from '@/hooks/useTodayAttendance';
import {
  APP_TIMEZONE,
  formatDateKey,
  formatDurationMinutes,
  formatElapsedSince,
  formatTime,
} from '@/lib/dateFormat';
import type { AttendanceDay } from '@/types/attendance';
import type { AuthUser } from '@/types/auth';

interface EmployeeCheckInDashboardProps {
  user: AuthUser;
  initialToday: AttendanceDay;
}

export function EmployeeCheckInDashboard({ user, initialToday }: EmployeeCheckInDashboardProps) {
  const nowMs = useLiveClock();
  const {
    today,
    isSyncing,
    isMutating,
    feedback,
    error,
    clearFeedback,
    clearError,
    refreshToday,
    checkIn,
    checkOut,
  } = useTodayAttendance(initialToday);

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

  return (
    <div className="space-y-6">
      {/* Feedback & Error Alerts */}
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={clearFeedback}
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
            onClick={clearError}
            aria-label="Dismiss error"
            className="text-red-500 hover:text-red-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Check-In / Check-Out Action Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="bg-slate-900 px-6 py-7 text-white sm:px-8 sm:py-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                  {user.employeeId}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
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

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome, {user.fullName}
              </h1>
              <p className="text-sm text-slate-300">
                {user.designation} &middot; {user.department}
              </p>

              <div className="pt-1 text-xs text-slate-400">
                <span>{formatDateKey(today.date)}</span>
                <span className="mx-2">&middot;</span>
                <span className="font-mono font-semibold text-slate-200">{liveClock}</span>
                <span className="ml-1.5">({APP_TIMEZONE})</span>
              </div>
            </div>

            {/* Big Check In / Check Out CTA */}
            <div className="flex flex-col items-stretch sm:items-end">
              {today.isCheckedIn ? (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void checkOut()}
                  className="inline-flex min-w-[220px] items-center justify-center gap-3 rounded-2xl bg-rose-600 px-8 py-4.5 text-base font-bold text-white shadow-lg shadow-rose-950/30 transition hover:bg-rose-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isMutating ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <LogOut className="h-5 w-5" />
                  )}
                  <span>{isMutating ? 'Checking Out...' : 'Check Out'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void checkIn()}
                  className="inline-flex min-w-[220px] items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-8 py-4.5 text-base font-bold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isMutating ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <LogIn className="h-5 w-5" />
                  )}
                  <span>
                    {isMutating
                      ? 'Checking In...'
                      : today.sessions.length > 0
                        ? 'Check In Again'
                        : 'Check In'}
                  </span>
                </button>
              )}
              <p className="mt-2 text-center text-xs text-slate-400 sm:text-right">
                {today.isCheckedIn
                  ? 'Ends your active attendance session'
                  : 'Records a server-verified check-in timestamp'}
              </p>
            </div>
          </div>

          {/* Active Session Banner */}
          {today.isCheckedIn && today.activeSession && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm ring-1 ring-emerald-400/25">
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

        {/* Today's Quick Summary Strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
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
                Completed Today
              </span>
              <Timer className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatDurationMinutes(today.totalMinutes)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {today.totalHours.toFixed(2)} hrs{today.isCheckedIn ? ' (excludes open session)' : ''}
            </p>
            {today.overtimeMinutes > 0 && (
              <span className="mt-1.5 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                Includes +{formatDurationMinutes(today.overtimeMinutes)} OT (&gt;
                {today.standardDailyHours}h/day)
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
                Past Records
              </span>
              <History className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Filter past attendance by month or custom date range.
            </p>
            <Link
              href="/employee/history"
              className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 transition hover:text-amber-700"
            >
              <span>View Attendance History</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Today's Sessions List */}
      <TodaySessionsCard
        today={today}
        nowMs={nowMs}
        isSyncing={isSyncing}
        onRefresh={() => void refreshToday()}
      />
    </div>
  );
}
