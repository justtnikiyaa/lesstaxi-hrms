import { formatDurationMinutes, formatTime, getMonthLabel } from '@/lib/dateFormat';
import type { MonthlyAttendanceReportData } from '@/types/report';

const MONTH_VALUE_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * Formats a numeric year and 1-based month into a `YYYY-MM` value suitable for `<input type="month">`.
 */
export function formatMonthValue(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Parses a `YYYY-MM` month picker string into `{ year, month }`, returning null if invalid.
 */
export function parseMonthValue(value: string): { year: number; month: number } | null {
  const match = MONTH_VALUE_REGEX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100) return null;
  return { year, month };
}

/**
 * Shifts a `{ year, month }` pair forward or backward by `deltaMonths`.
 */
export function shiftMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  return { year: nextYear, month: nextMonth };
}

/**
 * Computes average working hours per worked day, formatted to 2 decimal places.
 */
export function getAverageDailyHours(totalHours: number, totalDaysWorked: number): string {
  if (totalDaysWorked <= 0) return '0.00';
  return (totalHours / totalDaysWorked).toFixed(2);
}

/**
 * Formats a currency value with 2 decimal places and thousands separators.
 */
export function formatCurrency(amount: number, currency = 'LKR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeCsvCell(value: string): string {
  // Neutralize CSV formula injection (CWE-1236) before RFC 4180 quoting.
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * Serializes a monthly attendance report into a CSV string for HR download.
 */
export function buildMonthlyReportCsv(report: MonthlyAttendanceReportData): string {
  const rows: string[][] = [
    [
      'Employee ID',
      'Employee Name',
      'Department',
      'Date',
      'Sessions',
      'Open Session',
      'Regular Hours',
      'Overtime (OT) Hours',
      'Daily Total (Formatted)',
      'Daily Total (Hours)',
    ],
  ];

  for (const day of report.dailyRecords) {
    const sessionsText = day.sessions
      .map((s, idx) => {
        const checkIn = formatTime(s.checkIn);
        const checkOut = s.isOpen ? 'Open' : formatTime(s.checkOut);
        const dur = s.isOpen ? 'In Progress' : formatDurationMinutes(s.durationMinutes);
        return `#${idx + 1}: ${checkIn} - ${checkOut} (${dur})`;
      })
      .join(' | ');

    rows.push([
      report.employee.employeeId,
      report.employee.fullName,
      report.employee.department,
      day.date,
      sessionsText,
      day.hasOpenSession ? 'Yes' : 'No',
      day.regularHours.toFixed(2),
      day.overtimeHours.toFixed(2),
      formatDurationMinutes(day.totalMinutes),
      day.totalHours.toFixed(2),
    ]);
  }

  rows.push([]);
  rows.push([
    'Monthly Summary',
    `${getMonthLabel(report.period.month)} ${report.period.year}`,
    `Days Worked: ${report.summary.totalDaysWorked}`,
    `Sessions: ${report.summary.totalSessions}`,
    `Open Sessions: ${report.summary.openSessionsCount}`,
    `Standard: ${report.summary.standardDailyHours}h/day`,
    report.summary.regularHours.toFixed(2),
    report.summary.overtimeHours.toFixed(2),
    formatDurationMinutes(report.summary.totalMinutes),
    report.summary.totalHours.toFixed(2),
  ]);

  if (report.summary.salary) {
    const s = report.summary.salary;
    rows.push([
      'Basic Salary Estimate',
      `Hourly Rate: ${formatCurrency(s.hourlyRate, s.currency)}`,
      `Regular Pay: ${formatCurrency(s.regularPay, s.currency)}`,
      `OT Rate: ${s.overtimeMultiplier}x`,
      `OT Pay: ${formatCurrency(s.overtimePay, s.currency)}`,
      `Est. Gross Pay: ${formatCurrency(s.grossPay, s.currency)}`,
      '',
      '',
      '',
      '',
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * Triggers a browser download of the monthly report CSV file.
 */
export function downloadMonthlyReportCsv(report: MonthlyAttendanceReportData): void {
  const csvContent = buildMonthlyReportCsv(report);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance-${report.employee.employeeId}-${report.period.monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
