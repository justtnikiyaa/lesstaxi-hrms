import writeXlsxFile, { type Row } from 'write-excel-file/node';
import { env } from '../config/env';
import { Attendance, User } from '../models';
import { getMonthDateRange } from './attendance';
import { escapeSpreadsheetFormula } from './sanitize';

export interface EmployeeDailySessionDetail {
  id: string;
  checkIn: Date;
  checkOut: Date | null;
  isOpen: boolean;
  durationMinutes: number | null;
  durationHours: number | null;
}

export interface EmployeeDailyRecordDetail {
  date: string;
  sessions: EmployeeDailySessionDetail[];
  hasOpenSession: boolean;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface SalaryBreakdown {
  currency: string;
  hourlyRate: number;
  overtimeMultiplier: number;
  regularPay: number;
  overtimePay: number;
  grossPay: number;
}

export interface PayrollTotals {
  currency: string;
  overtimeMultiplier: number;
  regularPay: number;
  overtimePay: number;
  grossPay: number;
}

export function calculateSalaryBreakdown(
  regularHours: number,
  overtimeHours: number,
  hourlyRate: number,
): SalaryBreakdown {
  const safeRate = Number.isFinite(hourlyRate) && hourlyRate > 0 ? hourlyRate : 0;
  const overtimeMultiplier = env.overtimeRateMultiplier;
  const regularPay = Number((regularHours * safeRate).toFixed(2));
  const overtimePay = Number((overtimeHours * safeRate * overtimeMultiplier).toFixed(2));
  const grossPay = Number((regularPay + overtimePay).toFixed(2));

  return {
    currency: env.salaryCurrency,
    hourlyRate: safeRate,
    overtimeMultiplier,
    regularPay,
    overtimePay,
    grossPay,
  };
}

export interface EmployeeMonthlySummaryItem {
  employee: {
    id: string;
    employeeId: string;
    fullName: string;
    email: string;
    department: string;
    designation: string;
    hourlyRate: number;
    isActive: boolean;
  };
  daysWorked: number;
  totalSessions: number;
  openSessionsCount: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
  salary: SalaryBreakdown;
  dailyRecords: EmployeeDailyRecordDetail[];
}

export interface AllEmployeesMonthlyReport {
  period: {
    month: number;
    year: number;
    monthKey: string;
    startDate: string;
    endDate: string;
  };
  standardDailyHours: number;
  employees: EmployeeMonthlySummaryItem[];
  totals: {
    totalEmployees: number;
    employeesWithAttendance: number;
    totalDaysWorked: number;
    totalSessions: number;
    openSessionsCount: number;
    totalMinutes: number;
    totalHours: number;
    regularMinutes: number;
    regularHours: number;
    overtimeMinutes: number;
    overtimeHours: number;
    payroll: PayrollTotals;
  };
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function msToMinutes(ms: number): number {
  return Math.round(ms / 60000);
}

function msToHours(ms: number): number {
  return Number((ms / 3600000).toFixed(2));
}

function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || minutes < 0) return '-';
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatTimeColombo(date: Date | null): string {
  if (!date) return 'Open';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: env.appTimezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export async function buildAllEmployeesMonthlyReport(params: {
  month: number;
  year: number;
  status: 'all' | 'active' | 'inactive';
}): Promise<AllEmployeesMonthlyReport> {
  const { month, year, status } = params;
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const { startDate, endDate } = getMonthDateRange(monthKey);

  const userFilter: Record<string, unknown> = { role: 'employee' };
  if (status === 'active') userFilter.isActive = true;
  if (status === 'inactive') userFilter.isActive = false;

  const employeeDocs = await User.find(userFilter)
    .select('employeeId fullName email department designation hourlyRate isActive')
    .sort({ employeeId: 1 });

  const employeeIds = employeeDocs.map((e) => e._id);
  const attendanceDocs =
    employeeIds.length > 0
      ? await Attendance.find({
          userId: { $in: employeeIds },
          date: { $gte: startDate, $lte: endDate },
        }).sort({ date: 1 })
      : [];

  const attendanceByUser = new Map<string, typeof attendanceDocs>();
  for (const doc of attendanceDocs) {
    const key = doc.userId.toString();
    const list = attendanceByUser.get(key) ?? [];
    list.push(doc);
    attendanceByUser.set(key, list);
  }

  const standardDailyHours = env.standardWorkHoursPerDay;
  const standardDailyMs = standardDailyHours * 3600000;

  let grandDaysWorked = 0;
  let grandSessions = 0;
  let grandOpenSessions = 0;
  let grandTotalMs = 0;
  let grandRegularMs = 0;
  let grandOvertimeMs = 0;
  let grandRegularPay = 0;
  let grandOvertimePay = 0;
  let employeesWithAttendance = 0;

  const employees: EmployeeMonthlySummaryItem[] = employeeDocs.map((emp) => {
    const userDocs = attendanceByUser.get(emp._id.toString()) ?? [];

    let empTotalMs = 0;
    let empRegularMs = 0;
    let empOvertimeMs = 0;
    let empSessions = 0;
    let empOpenSessions = 0;

    const dailyRecords: EmployeeDailyRecordDetail[] = userDocs.map((doc) => {
      let dayTotalMs = 0;
      let hasOpenSession = false;

      const sessions: EmployeeDailySessionDetail[] = doc.sessions.map((session) => {
        empSessions += 1;

        if (!session.checkOut) {
          hasOpenSession = true;
          empOpenSessions += 1;
          return {
            id: session._id.toString(),
            checkIn: session.checkIn,
            checkOut: null,
            isOpen: true,
            durationMinutes: null,
            durationHours: null,
          };
        }

        const diffMs = Math.max(0, session.checkOut.getTime() - session.checkIn.getTime());
        dayTotalMs += diffMs;

        return {
          id: session._id.toString(),
          checkIn: session.checkIn,
          checkOut: session.checkOut,
          isOpen: false,
          durationMinutes: msToMinutes(diffMs),
          durationHours: msToHours(diffMs),
        };
      });

      const dayRegularMs = Math.min(dayTotalMs, standardDailyMs);
      const dayOvertimeMs = Math.max(0, dayTotalMs - standardDailyMs);

      empTotalMs += dayTotalMs;
      empRegularMs += dayRegularMs;
      empOvertimeMs += dayOvertimeMs;

      return {
        date: doc.date,
        sessions,
        hasOpenSession,
        totalMinutes: msToMinutes(dayTotalMs),
        totalHours: msToHours(dayTotalMs),
        regularMinutes: msToMinutes(dayRegularMs),
        regularHours: msToHours(dayRegularMs),
        overtimeMinutes: msToMinutes(dayOvertimeMs),
        overtimeHours: msToHours(dayOvertimeMs),
      };
    });

    if (dailyRecords.length > 0) {
      employeesWithAttendance += 1;
    }

    grandDaysWorked += dailyRecords.length;
    grandSessions += empSessions;
    grandOpenSessions += empOpenSessions;
    grandTotalMs += empTotalMs;
    grandRegularMs += empRegularMs;
    grandOvertimeMs += empOvertimeMs;

    const empRegularHours = msToHours(empRegularMs);
    const empOvertimeHours = msToHours(empOvertimeMs);
    const empTotalHours = msToHours(empTotalMs);
    const hourlyRate = Number(emp.hourlyRate ?? 0);
    const salary = calculateSalaryBreakdown(empRegularHours, empOvertimeHours, hourlyRate);

    grandRegularPay += salary.regularPay;
    grandOvertimePay += salary.overtimePay;

    return {
      employee: {
        id: emp._id.toString(),
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        email: emp.email,
        department: emp.department,
        designation: emp.designation,
        hourlyRate,
        isActive: emp.isActive,
      },
      daysWorked: dailyRecords.length,
      totalSessions: empSessions,
      openSessionsCount: empOpenSessions,
      totalMinutes: msToMinutes(empTotalMs),
      totalHours: empTotalHours,
      regularMinutes: msToMinutes(empRegularMs),
      regularHours: empRegularHours,
      overtimeMinutes: msToMinutes(empOvertimeMs),
      overtimeHours: empOvertimeHours,
      salary,
      dailyRecords,
    };
  });

  const roundedRegularPay = Number(grandRegularPay.toFixed(2));
  const roundedOvertimePay = Number(grandOvertimePay.toFixed(2));

  return {
    period: {
      month,
      year,
      monthKey,
      startDate,
      endDate,
    },
    standardDailyHours,
    employees,
    totals: {
      totalEmployees: employees.length,
      employeesWithAttendance,
      totalDaysWorked: grandDaysWorked,
      totalSessions: grandSessions,
      openSessionsCount: grandOpenSessions,
      totalMinutes: msToMinutes(grandTotalMs),
      totalHours: msToHours(grandTotalMs),
      regularMinutes: msToMinutes(grandRegularMs),
      regularHours: msToHours(grandRegularMs),
      overtimeMinutes: msToMinutes(grandOvertimeMs),
      overtimeHours: msToHours(grandOvertimeMs),
      payroll: {
        currency: env.salaryCurrency,
        overtimeMultiplier: env.overtimeRateMultiplier,
        regularPay: roundedRegularPay,
        overtimePay: roundedOvertimePay,
        grossPay: Number((roundedRegularPay + roundedOvertimePay).toFixed(2)),
      },
    },
  };
}

function headerCell(value: string, align: 'left' | 'right' = 'left') {
  return {
    type: String,
    value,
    fontWeight: 'bold' as const,
    textColor: '#FFFFFF',
    backgroundColor: '#0F172A',
    align,
    alignVertical: 'center' as const,
  };
}

function safeStr(value: string): string {
  return escapeSpreadsheetFormula(value);
}

export async function buildAllEmployeesExcelBuffer(
  report: AllEmployeesMonthlyReport,
): Promise<Buffer> {
  const monthName = MONTH_NAMES[report.period.month - 1] ?? `Month ${report.period.month}`;
  const periodTitle = `${monthName} ${report.period.year}`;
  const generatedAt = new Intl.DateTimeFormat('en-US', {
    timeZone: env.appTimezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  // =========================================================================
  // Sheet 1: Monthly Summary (All Employees)
  // =========================================================================
  const summaryRows: Row[] = [
    [
      {
        type: String,
        value: `LessTaxi HRMS - All Employees Attendance & Payroll Report (${periodTitle})`,
        fontWeight: 'bold',
        fontSize: 13,
        textColor: '#0F172A',
        columnSpan: 15,
      },
    ],
    [
      {
        type: String,
        value: `Period: ${report.period.startDate} to ${report.period.endDate} | Standard Day: ${report.standardDailyHours}h | OT Rate: ${report.totals.payroll.overtimeMultiplier}x | Currency: ${report.totals.payroll.currency} | Generated: ${generatedAt}`,
        fontStyle: 'italic',
        fontSize: 10,
        textColor: '#475569',
        columnSpan: 15,
      },
    ],
    [],
    [
      headerCell('Employee ID'),
      headerCell('Full Name'),
      headerCell('Email'),
      headerCell('Department'),
      headerCell('Designation'),
      headerCell('Status'),
      headerCell('Days Worked', 'right'),
      headerCell('Sessions', 'right'),
      headerCell('Open Sessions', 'right'),
      headerCell('Regular Hours', 'right'),
      headerCell(`OT Hours (>${report.standardDailyHours}h)`, 'right'),
      headerCell('Total Hours', 'right'),
      headerCell(`Rate (${report.totals.payroll.currency}/hr)`, 'right'),
      headerCell(`OT Pay (${report.totals.payroll.currency})`, 'right'),
      headerCell(`Est. Gross (${report.totals.payroll.currency})`, 'right'),
    ],
  ];

  report.employees.forEach((item, index) => {
    const bg = index % 2 === 1 ? '#F8FAFC' : undefined;
    summaryRows.push([
      { type: String, value: safeStr(item.employee.employeeId), backgroundColor: bg },
      { type: String, value: safeStr(item.employee.fullName), backgroundColor: bg },
      { type: String, value: safeStr(item.employee.email), backgroundColor: bg },
      { type: String, value: safeStr(item.employee.department), backgroundColor: bg },
      { type: String, value: safeStr(item.employee.designation), backgroundColor: bg },
      {
        type: String,
        value: item.employee.isActive ? 'Active' : 'Inactive',
        backgroundColor: bg,
      },
      { type: Number, value: item.daysWorked, align: 'right', backgroundColor: bg },
      { type: Number, value: item.totalSessions, align: 'right', backgroundColor: bg },
      { type: Number, value: item.openSessionsCount, align: 'right', backgroundColor: bg },
      {
        type: Number,
        value: item.regularHours,
        format: '0.00',
        align: 'right',
        backgroundColor: bg,
      },
      {
        type: Number,
        value: item.overtimeHours,
        format: '0.00',
        align: 'right',
        fontWeight: item.overtimeHours > 0 ? 'bold' : undefined,
        textColor: item.overtimeHours > 0 ? '#B45309' : '#0F172A',
        backgroundColor: bg,
      },
      {
        type: Number,
        value: item.totalHours,
        format: '0.00',
        align: 'right',
        fontWeight: 'bold',
        backgroundColor: bg,
      },
      {
        type: Number,
        value: item.salary.hourlyRate,
        format: '#,##0.00',
        align: 'right',
        backgroundColor: bg,
      },
      {
        type: Number,
        value: item.salary.overtimePay,
        format: '#,##0.00',
        align: 'right',
        backgroundColor: bg,
      },
      {
        type: Number,
        value: item.salary.grossPay,
        format: '#,##0.00',
        align: 'right',
        fontWeight: 'bold',
        backgroundColor: bg,
      },
    ]);
  });

  summaryRows.push([
    { type: String, value: 'TOTAL', fontWeight: 'bold', backgroundColor: '#FEF3C7' },
    {
      type: String,
      value: `${report.totals.totalEmployees} Employees (${report.totals.employeesWithAttendance} with records)`,
      fontWeight: 'bold',
      backgroundColor: '#FEF3C7',
      columnSpan: 5,
    },
    null,
    null,
    null,
    null,
    {
      type: Number,
      value: report.totals.totalDaysWorked,
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.totalSessions,
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.openSessionsCount,
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.regularHours,
      format: '0.00',
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.overtimeHours,
      format: '0.00',
      fontWeight: 'bold',
      align: 'right',
      textColor: report.totals.overtimeHours > 0 ? '#B45309' : '#0F172A',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.totalHours,
      format: '0.00',
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    { type: String, value: '-', align: 'right', fontWeight: 'bold', backgroundColor: '#FEF3C7' },
    {
      type: Number,
      value: report.totals.payroll.overtimePay,
      format: '#,##0.00',
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
    {
      type: Number,
      value: report.totals.payroll.grossPay,
      format: '#,##0.00',
      fontWeight: 'bold',
      align: 'right',
      backgroundColor: '#FEF3C7',
    },
  ]);

  // =========================================================================
  // Sheet 2: Daily Attendance Details (All Employees)
  // =========================================================================
  const detailRows: Row[] = [
    [
      {
        type: String,
        value: `LessTaxi HRMS - Daily Attendance Sessions (${periodTitle})`,
        fontWeight: 'bold',
        fontSize: 13,
        textColor: '#0F172A',
        columnSpan: 11,
      },
    ],
    [
      {
        type: String,
        value: `All check-in/check-out sessions per employee for ${report.period.startDate} to ${report.period.endDate} (${env.appTimezone})`,
        fontStyle: 'italic',
        fontSize: 10,
        textColor: '#475569',
        columnSpan: 11,
      },
    ],
    [],
    [
      headerCell('Employee ID'),
      headerCell('Full Name'),
      headerCell('Department'),
      headerCell('Date'),
      headerCell('Sessions (Check In - Check Out)'),
      headerCell('Sessions', 'right'),
      headerCell('Open Session'),
      headerCell('Regular Hours', 'right'),
      headerCell('OT Hours', 'right'),
      headerCell('Daily Total'),
      headerCell('Total Hours', 'right'),
    ],
  ];

  let detailCount = 0;
  for (const item of report.employees) {
    for (const day of item.dailyRecords) {
      const sessionsSummary = day.sessions
        .map((s, idx) => {
          const checkIn = formatTimeColombo(s.checkIn);
          const checkOut = s.isOpen ? 'Open' : formatTimeColombo(s.checkOut);
          const dur = s.isOpen ? 'In Progress' : formatDurationMinutes(s.durationMinutes);
          return `#${idx + 1}: ${checkIn} - ${checkOut} (${dur})`;
        })
        .join(' | ');

      const bg = detailCount % 2 === 1 ? '#F8FAFC' : undefined;
      detailRows.push([
        { type: String, value: safeStr(item.employee.employeeId), backgroundColor: bg },
        { type: String, value: safeStr(item.employee.fullName), backgroundColor: bg },
        { type: String, value: safeStr(item.employee.department), backgroundColor: bg },
        { type: String, value: day.date, backgroundColor: bg },
        { type: String, value: safeStr(sessionsSummary), wrap: true, backgroundColor: bg },
        { type: Number, value: day.sessions.length, align: 'right', backgroundColor: bg },
        { type: String, value: day.hasOpenSession ? 'Yes' : 'No', backgroundColor: bg },
        {
          type: Number,
          value: day.regularHours,
          format: '0.00',
          align: 'right',
          backgroundColor: bg,
        },
        {
          type: Number,
          value: day.overtimeHours,
          format: '0.00',
          align: 'right',
          fontWeight: day.overtimeHours > 0 ? 'bold' : undefined,
          textColor: day.overtimeHours > 0 ? '#B45309' : '#0F172A',
          backgroundColor: bg,
        },
        { type: String, value: formatDurationMinutes(day.totalMinutes), backgroundColor: bg },
        {
          type: Number,
          value: day.totalHours,
          format: '0.00',
          align: 'right',
          fontWeight: 'bold',
          backgroundColor: bg,
        },
      ]);
      detailCount += 1;
    }
  }

  if (detailCount === 0) {
    detailRows.push([
      {
        type: String,
        value: `No attendance records were logged for ${periodTitle}.`,
        fontStyle: 'italic',
        textColor: '#64748B',
        columnSpan: 11,
      },
    ]);
  }

  return writeXlsxFile([
    {
      sheet: 'Monthly Summary',
      data: summaryRows,
      stickyRowsCount: 4,
      columns: [
        { width: 14 },
        { width: 24 },
        { width: 28 },
        { width: 18 },
        { width: 22 },
        { width: 12 },
        { width: 13 },
        { width: 12 },
        { width: 14 },
        { width: 15 },
        { width: 16 },
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 17 },
      ],
    },
    {
      sheet: 'Daily Attendance',
      data: detailRows,
      stickyRowsCount: 4,
      columns: [
        { width: 14 },
        { width: 22 },
        { width: 18 },
        { width: 14 },
        { width: 52 },
        { width: 12 },
        { width: 14 },
        { width: 14 },
        { width: 14 },
        { width: 15 },
        { width: 14 },
      ],
    },
  ]).toBuffer();
}
