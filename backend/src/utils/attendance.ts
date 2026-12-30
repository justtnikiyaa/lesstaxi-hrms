import { env } from '../config/env';
import { ISession } from '../models';

/**
 * Formats a Date into a YYYY-MM-DD calendar key in the configured company timezone
 * (defaults to Asia/Colombo), avoiding UTC midnight day-shift issues.
 */
export function getDateKey(date: Date = new Date(), timeZone: string = env.appTimezone): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Validates that a YYYY-MM-DD string represents an actual calendar date (e.g. rejects 2026-02-31).
 */
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Returns the first and last YYYY-MM-DD date keys for a YYYY-MM month string.
 */
export function getMonthDateRange(monthKey: string): { startDate: string; endDate: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function calculateSessionMinutes(checkIn: Date, checkOut: Date | null): number {
  if (!checkOut) return 0;
  const diffMs = checkOut.getTime() - checkIn.getTime();
  return diffMs > 0 ? Math.round(diffMs / 60000) : 0;
}

export function minutesToHours(minutes: number): number {
  return Number((minutes / 60).toFixed(2));
}

export interface FormattedSession {
  id: string;
  checkIn: Date;
  checkOut: Date | null;
  durationMinutes: number;
}

export interface FormattedAttendanceDay {
  id: string | null;
  date: string;
  isCheckedIn: boolean;
  activeSession: { id: string; checkIn: Date } | null;
  sessions: FormattedSession[];
  totalMinutes: number;
  totalHours: number;
}

export function formatAttendanceRecord(
  doc: {
    _id: { toString(): string };
    date: string;
    sessions: Iterable<ISession>;
  } | null,
  fallbackDate: string,
): FormattedAttendanceDay {
  if (!doc) {
    return {
      id: null,
      date: fallbackDate,
      isCheckedIn: false,
      activeSession: null,
      sessions: [],
      totalMinutes: 0,
      totalHours: 0,
    };
  }

  const sessions: FormattedSession[] = [];
  let totalMinutes = 0;
  let activeSession: { id: string; checkIn: Date } | null = null;

  for (const s of doc.sessions) {
    const durationMinutes = calculateSessionMinutes(s.checkIn, s.checkOut);
    totalMinutes += durationMinutes;
    const id = s._id.toString();
    if (s.checkOut === null) {
      activeSession = { id, checkIn: s.checkIn };
    }
    sessions.push({
      id,
      checkIn: s.checkIn,
      checkOut: s.checkOut,
      durationMinutes,
    });
  }

  return {
    id: doc._id.toString(),
    date: doc.date,
    isCheckedIn: activeSession !== null,
    activeSession,
    sessions,
    totalMinutes,
    totalHours: minutesToHours(totalMinutes),
  };
}
