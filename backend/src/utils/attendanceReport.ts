import ExcelJS from 'exceljs';
import { env } from '../config/env';
import { Attendance, User } from '../models';
import { getMonthDateRange } from './attendance';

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

export interface EmployeeMonthlySummaryItem {
  employee: {
    id: string;
    employeeId: string;
    fullName: string;
    email: string;
    department: string;
    designation: string;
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
    .select('employeeId fullName email department designation isActive')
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

    return {
      employee: {
        id: emp._id.toString(),
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        email: emp.email,
        department: emp.department,
        designation: emp.designation,
        isActive: emp.isActive,
      },
      daysWorked: dailyRecords.length,
      totalSessions: empSessions,
      openSessionsCount: empOpenSessions,
      totalMinutes: msToMinutes(empTotalMs),
      totalHours: msToHours(empTotalMs),
      regularMinutes: msToMinutes(empRegularMs),
      regularHours: msToHours(empRegularMs),
      overtimeMinutes: msToMinutes(empOvertimeMs),
      overtimeHours: msToHours(empOvertimeMs),
      dailyRecords,
    };
  });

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
    },
  };
}

function styleHeaderRow(row: ExcelJS.Row): void {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });
}

function applyDataRowStyle(row: ExcelJS.Row, isZebra: boolean): void {
  row.height = 20;
  row.eachCell((cell) => {
    cell.font = { size: 10, color: { argb: 'FF0F172A' } };
    if (isZebra) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF8FAFC' },
      };
    }
    cell.alignment = { vertical: 'middle' };
    cell.border = {
      bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } },
    };
  });
}

export async function buildAllEmployeesExcelBuffer(
  report: AllEmployeesMonthlyReport,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'LessTaxi HRMS';
  workbook.created = new Date();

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
  const summarySheet = workbook.addWorksheet('Monthly Summary', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  summarySheet.mergeCells('A1:L1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = `LessTaxi HRMS — All Employees Attendance Report (${periodTitle})`;
  titleCell.font = { bold: true, size: 14, color: { argb: 'FF0F172A' } };
  summarySheet.getRow(1).height = 26;

  summarySheet.mergeCells('A2:L2');
  const subtitleCell = summarySheet.getCell('A2');
  subtitleCell.value = `Period: ${report.period.startDate} to ${report.period.endDate} | Standard Day: ${report.standardDailyHours}h | Timezone: ${env.appTimezone} | Generated: ${generatedAt}`;
  subtitleCell.font = { size: 10, italic: true, color: { argb: 'FF475569' } };
  summarySheet.getRow(2).height = 18;

  summarySheet.columns = [
    { key: 'employeeId', width: 14 },
    { key: 'fullName', width: 24 },
    { key: 'email', width: 28 },
    { key: 'department', width: 18 },
    { key: 'designation', width: 22 },
    { key: 'status', width: 12 },
    { key: 'daysWorked', width: 13 },
    { key: 'totalSessions', width: 14 },
    { key: 'openSessions', width: 14 },
    { key: 'regularHours', width: 15 },
    { key: 'overtimeHours', width: 16 },
    { key: 'totalHours', width: 15 },
  ];

  const summaryHeader = summarySheet.getRow(4);
  summaryHeader.values = [
    'Employee ID',
    'Full Name',
    'Email',
    'Department',
    'Designation',
    'Status',
    'Days Worked',
    'Sessions',
    'Open Sessions',
    'Regular Hours',
    `OT Hours (>${report.standardDailyHours}h)`,
    'Total Hours',
  ];
  styleHeaderRow(summaryHeader);
  ['G', 'H', 'I', 'J', 'K', 'L'].forEach((col) => {
    summarySheet.getCell(`${col}4`).alignment = { vertical: 'middle', horizontal: 'right' };
  });

  report.employees.forEach((item, index) => {
    const row = summarySheet.addRow([
      item.employee.employeeId,
      item.employee.fullName,
      item.employee.email,
      item.employee.department,
      item.employee.designation,
      item.employee.isActive ? 'Active' : 'Inactive',
      item.daysWorked,
      item.totalSessions,
      item.openSessionsCount,
      item.regularHours,
      item.overtimeHours,
      item.totalHours,
    ]);
    applyDataRowStyle(row, index % 2 === 1);
    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };
    row.getCell(10).numFmt = '0.00';
    row.getCell(11).numFmt = '0.00';
    row.getCell(12).numFmt = '0.00';
    if (item.overtimeHours > 0) {
      row.getCell(11).font = { bold: true, size: 10, color: { argb: 'FF4338CA' } };
    }
    row.getCell(12).font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
  });

  const totalRow = summarySheet.addRow([
    'TOTAL',
    `${report.totals.totalEmployees} Employees (${report.totals.employeesWithAttendance} with records)`,
    '',
    '',
    '',
    '',
    report.totals.totalDaysWorked,
    report.totals.totalSessions,
    report.totals.openSessionsCount,
    report.totals.regularHours,
    report.totals.overtimeHours,
    report.totals.totalHours,
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell, colNum) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FF0F172A' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF3C7' },
    };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0F172A' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
    };
    if (colNum >= 7) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    if (colNum >= 10) {
      cell.numFmt = '0.00';
    }
  });

  // =========================================================================
  // Sheet 2: Daily Attendance Details (All Employees)
  // =========================================================================
  const detailSheet = workbook.addWorksheet('Daily Attendance', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  detailSheet.mergeCells('A1:K1');
  const detailTitle = detailSheet.getCell('A1');
  detailTitle.value = `LessTaxi HRMS — Daily Attendance Sessions (${periodTitle})`;
  detailTitle.font = { bold: true, size: 14, color: { argb: 'FF0F172A' } };
  detailSheet.getRow(1).height = 26;

  detailSheet.mergeCells('A2:K2');
  const detailSubtitle = detailSheet.getCell('A2');
  detailSubtitle.value = `All check-in/check-out sessions per employee for ${report.period.startDate} to ${report.period.endDate} (${env.appTimezone})`;
  detailSubtitle.font = { size: 10, italic: true, color: { argb: 'FF475569' } };
  detailSheet.getRow(2).height = 18;

  detailSheet.columns = [
    { key: 'employeeId', width: 14 },
    { key: 'fullName', width: 22 },
    { key: 'department', width: 18 },
    { key: 'date', width: 14 },
    { key: 'sessions', width: 52 },
    { key: 'sessionCount', width: 12 },
    { key: 'hasOpen', width: 14 },
    { key: 'regularHours', width: 14 },
    { key: 'overtimeHours', width: 14 },
    { key: 'totalFormatted', width: 15 },
    { key: 'totalHours', width: 14 },
  ];

  const detailHeader = detailSheet.getRow(4);
  detailHeader.values = [
    'Employee ID',
    'Full Name',
    'Department',
    'Date',
    'Sessions (Check In - Check Out)',
    'Sessions',
    'Open Session',
    'Regular Hours',
    'OT Hours',
    'Daily Total',
    'Total Hours',
  ];
  styleHeaderRow(detailHeader);
  ['F', 'H', 'I', 'K'].forEach((col) => {
    detailSheet.getCell(`${col}4`).alignment = { vertical: 'middle', horizontal: 'right' };
  });

  let detailRowIdx = 0;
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

      const row = detailSheet.addRow([
        item.employee.employeeId,
        item.employee.fullName,
        item.employee.department,
        day.date,
        sessionsSummary,
        day.sessions.length,
        day.hasOpenSession ? 'Yes' : 'No',
        day.regularHours,
        day.overtimeHours,
        formatDurationMinutes(day.totalMinutes),
        day.totalHours,
      ]);

      applyDataRowStyle(row, detailRowIdx % 2 === 1);
      row.getCell(5).alignment = { vertical: 'middle', wrapText: true };
      row.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };
      row.getCell(8).numFmt = '0.00';
      row.getCell(9).numFmt = '0.00';
      row.getCell(11).numFmt = '0.00';
      if (day.overtimeHours > 0) {
        row.getCell(9).font = { bold: true, size: 10, color: { argb: 'FF4338CA' } };
      }
      detailRowIdx += 1;
    }
  }

  if (detailRowIdx === 0) {
    detailSheet.mergeCells('A5:K5');
    const emptyCell = detailSheet.getCell('A5');
    emptyCell.value = `No attendance records were logged for ${periodTitle}.`;
    emptyCell.font = { italic: true, size: 10, color: { argb: 'FF64748B' } };
    detailSheet.getRow(5).height = 24;
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
