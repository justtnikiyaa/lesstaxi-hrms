export const APP_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE || 'Asia/Colombo';

export const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
] as const;

/**
 * Returns the current year, month (1-12), and YYYY-MM key in the configured company timezone.
 */
export function getCurrentPeriod(date: Date = new Date()): {
  year: number;
  month: number;
  monthKey: string;
  dateKey: string;
} {
  const dateKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

  const [yearStr, monthStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);

  return {
    year,
    month,
    monthKey: `${yearStr}-${monthStr}`,
    dateKey,
  };
}

/**
 * Formats an ISO timestamp into a local time string in the company timezone (e.g. "09:15 AM").
 */
export function formatTime(isoString: string | null): string {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(parsed);
}

/**
 * Formats a YYYY-MM-DD calendar date key into a readable date (e.g. "Thu, Dec 31, 2026").
 */
export function formatDateKey(
  dateKey: string,
  options: { includeWeekday?: boolean } = { includeWeekday: true },
): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;

  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: options.includeWeekday ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(utcDate);
}

/**
 * Formats total minutes as a compact human-readable duration (e.g. "8h 30m", "45m", "0m").
 */
export function formatDurationMinutes(totalMinutes: number | null): string {
  if (totalMinutes === null || totalMinutes < 0) return '—';
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Formats live elapsed time between a start ISO timestamp and nowMs as HH:MM:SS.
 */
export function formatElapsedSince(startIso: string, nowMs: number): string {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) return '00:00:00';
  const diffSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;

  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getMonthLabel(month: number): string {
  return MONTH_OPTIONS.find((m) => m.value === month)?.label ?? `Month ${month}`;
}
