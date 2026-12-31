'use client';

import { Clock, RefreshCw } from 'lucide-react';
import {
  formatDateKey,
  formatDurationMinutes,
  formatElapsedSince,
  formatTime,
} from '@/lib/dateFormat';
import type { AttendanceDay } from '@/types/attendance';

interface TodaySessionsCardProps {
  today: AttendanceDay;
  nowMs: number | null;
  isSyncing: boolean;
  onRefresh: () => void;
}

export function TodaySessionsCard({ today, nowMs, isSyncing, onRefresh }: TodaySessionsCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">Today&apos;s Sessions</h3>
          <p className="text-xs text-slate-500">
            {formatDateKey(today.date)} ({today.date}) &middot; Multiple check-in/check-out sessions
            per day are supported.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {today.sessions.length > 0 && (
            <span className="text-xs font-medium text-slate-600">
              Completed:{' '}
              <strong className="font-semibold text-slate-900">
                {formatDurationMinutes(today.totalMinutes)}
              </strong>{' '}
              ({today.totalHours.toFixed(2)} hrs)
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isSyncing}
            aria-label="Refresh today's sessions"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {today.sessions.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
          <Clock className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2.5 text-sm font-semibold text-slate-800">No sessions recorded today</p>
          <p className="mt-1 text-xs text-slate-500">
            Use the <strong>Check In</strong> button above to start your first work session.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile session cards */}
          <div className="mt-4 space-y-2.5 sm:hidden">
            {today.sessions.map((session, idx) => {
              const isOpen = session.checkOut === null;
              return (
                <div
                  key={session.id}
                  className={`rounded-xl border p-3.5 ${
                    isOpen
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                      Session #{idx + 1}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-800">
                      {isOpen
                        ? nowMs !== null
                          ? formatElapsedSince(session.checkIn, nowMs)
                          : 'Active'
                        : formatDurationMinutes(session.durationMinutes)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-700">
                    <span>
                      In: <strong className="font-mono">{formatTime(session.checkIn)}</strong>
                    </span>
                    {isOpen ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        In Progress
                      </span>
                    ) : (
                      <span>
                        Out: <strong className="font-mono">{formatTime(session.checkOut)}</strong>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="mt-5 hidden overflow-x-auto sm:block">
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
                    <tr key={session.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-medium text-slate-700">Session #{idx + 1}</td>
                      <td className="px-4 py-3.5 font-mono font-medium text-slate-900">
                        {formatTime(session.checkIn)}
                      </td>
                      <td className="px-4 py-3.5">
                        {isOpen ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            In Progress
                          </span>
                        ) : (
                          <span className="font-mono font-medium text-slate-900">
                            {formatTime(session.checkOut)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-700">
                        {isOpen
                          ? nowMs !== null
                            ? formatElapsedSince(session.checkIn, nowMs)
                            : 'Active'
                          : formatDurationMinutes(session.durationMinutes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
