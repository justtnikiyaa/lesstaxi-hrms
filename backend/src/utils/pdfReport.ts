import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { env } from '../config/env';
import type {
  AllEmployeesMonthlyReport,
  EmployeeDailyRecordDetail,
  SalaryBreakdown,
} from './attendanceReport';

export interface SingleEmployeePdfReport {
  employee: {
    employeeId: string;
    fullName: string;
    email: string;
    department: string;
    designation: string;
    hourlyRate: number;
    isActive: boolean;
  };
  period: {
    month: number;
    year: number;
    monthKey: string;
    startDate: string;
    endDate: string;
  };
  dailyRecords: EmployeeDailyRecordDetail[];
  summary: {
    standardDailyHours: number;
    totalDaysWorked: number;
    totalSessions: number;
    openSessionsCount: number;
    totalMinutes: number;
    totalHours: number;
    regularMinutes: number;
    regularHours: number;
    overtimeMinutes: number;
    overtimeHours: number;
    salary: SalaryBreakdown;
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

const SLATE_900 = rgb(0.059, 0.09, 0.165);
const SLATE_700 = rgb(0.2, 0.255, 0.333);
const SLATE_500 = rgb(0.392, 0.455, 0.545);
const SLATE_200 = rgb(0.886, 0.91, 0.941);
const SLATE_50 = rgb(0.973, 0.98, 0.988);
const AMBER_600 = rgb(0.851, 0.467, 0.024);
const AMBER_50 = rgb(1, 0.984, 0.922);
const WHITE = rgb(1, 1, 1);

function sanitizePdfText(value: string): string {
  // Standard WinAnsi fonts only support Latin-1 characters; strip unsupported glyphs safely.
  return value.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ').trim();
}

function truncateText(text: string, maxChars: number): string {
  const safe = sanitizePdfText(text);
  return safe.length > maxChars ? `${safe.slice(0, maxChars - 3)}...` : safe;
}

function formatDuration(minutes: number | null): string {
  if (minutes === null || minutes < 0) return '-';
  const rounded = Math.round(minutes);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatTime(date: Date | null): string {
  if (!date) return 'Open';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: env.appTimezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function formatMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function drawHeaderBanner(
  page: PDFPage,
  fontBold: PDFFont,
  fontRegular: PDFFont,
  title: string,
  subtitle: string,
): number {
  const { width, height } = page.getSize();
  const bannerHeight = 68;

  page.drawRectangle({
    x: 0,
    y: height - bannerHeight,
    width,
    height: bannerHeight,
    color: SLATE_900,
  });

  page.drawRectangle({
    x: 0,
    y: height - bannerHeight - 3,
    width,
    height: 3,
    color: AMBER_600,
  });

  page.drawText('LESSTAXI HRMS', {
    x: 36,
    y: height - 22,
    size: 8.5,
    font: fontBold,
    color: AMBER_600,
  });

  page.drawText(sanitizePdfText(title), {
    x: 36,
    y: height - 40,
    size: 15,
    font: fontBold,
    color: WHITE,
  });

  page.drawText(sanitizePdfText(subtitle), {
    x: 36,
    y: height - 56,
    size: 8.5,
    font: fontRegular,
    color: SLATE_200,
  });

  return height - bannerHeight - 24;
}

function drawPageFooters(doc: PDFDocument, fontRegular: PDFFont): void {
  const pages = doc.getPages();
  const generated = new Intl.DateTimeFormat('en-US', {
    timeZone: env.appTimezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  pages.forEach((page, idx) => {
    const { width } = page.getSize();
    page.drawLine({
      start: { x: 36, y: 36 },
      end: { x: width - 36, y: 36 },
      thickness: 0.5,
      color: SLATE_200,
    });
    page.drawText(`LessTaxi HRMS | Generated ${generated} (${env.appTimezone})`, {
      x: 36,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: SLATE_500,
    });
    const pageLabel = `Page ${idx + 1} of ${pages.length}`;
    const labelWidth = fontRegular.widthOfTextAtSize(pageLabel, 7.5);
    page.drawText(pageLabel, {
      x: width - 36 - labelWidth,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: SLATE_500,
    });
  });
}

export async function buildSingleEmployeePdfBuffer(
  report: SingleEmployeePdfReport,
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const monthName = MONTH_NAMES[report.period.month - 1] ?? `Month ${report.period.month}`;
  const periodLabel = `${monthName} ${report.period.year}`;

  let page = doc.addPage([595.28, 841.89]); // A4 portrait
  const pageWidth = page.getSize().width;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  let y = drawHeaderBanner(
    page,
    fontBold,
    fontRegular,
    `Monthly Attendance & Salary Report - ${periodLabel}`,
    `${report.employee.fullName} (${report.employee.employeeId}) | ${report.employee.designation} - ${report.employee.department}`,
  );

  // Summary KPI Box
  const boxHeight = 64;
  page.drawRectangle({
    x: margin,
    y: y - boxHeight,
    width: contentWidth,
    height: boxHeight,
    color: SLATE_50,
    borderColor: SLATE_200,
    borderWidth: 0.75,
  });

  const kpis = [
    {
      label: 'TOTAL HOURS',
      value: `${formatDuration(report.summary.totalMinutes)} (${report.summary.totalHours.toFixed(2)}h)`,
    },
    {
      label: `OT HOURS (>${report.summary.standardDailyHours}H/DAY)`,
      value: `${formatDuration(report.summary.overtimeMinutes)} (${report.summary.overtimeHours.toFixed(2)}h)`,
    },
    {
      label: 'DAYS / SESSIONS',
      value: `${report.summary.totalDaysWorked} days / ${report.summary.totalSessions} sessions`,
    },
    {
      label: 'EST. GROSS SALARY',
      value:
        report.summary.salary.hourlyRate > 0
          ? formatMoney(report.summary.salary.grossPay, report.summary.salary.currency)
          : 'Rate not set',
    },
  ];

  const colW = contentWidth / 4;
  kpis.forEach((kpi, idx) => {
    const x = margin + idx * colW + 10;
    page.drawText(kpi.label, {
      x,
      y: y - 18,
      size: 7,
      font: fontBold,
      color: SLATE_500,
    });
    page.drawText(truncateText(kpi.value, 24), {
      x,
      y: y - 36,
      size: 9.5,
      font: fontBold,
      color: idx === 1 && report.summary.overtimeMinutes > 0 ? AMBER_600 : SLATE_900,
    });
  });

  const salaryNote =
    report.summary.salary.hourlyRate > 0
      ? `Rate: ${formatMoney(report.summary.salary.hourlyRate, report.summary.salary.currency)}/hr | Regular Pay: ${formatMoney(report.summary.salary.regularPay, report.summary.salary.currency)} | OT Pay (${report.summary.salary.overtimeMultiplier}x): ${formatMoney(report.summary.salary.overtimePay, report.summary.salary.currency)}`
      : 'Hourly rate is set to 0. Set an hourly rate on the employee profile to calculate monthly pay.';

  page.drawText(truncateText(salaryNote, 110), {
    x: margin + 10,
    y: y - 54,
    size: 7.5,
    font: fontRegular,
    color: SLATE_700,
  });

  y -= boxHeight + 18;

  const drawTableHeader = (targetPage: PDFPage, startY: number): number => {
    targetPage.drawRectangle({
      x: margin,
      y: startY - 22,
      width: contentWidth,
      height: 22,
      color: SLATE_900,
    });
    const cols = [
      { text: 'Date', x: margin + 8 },
      { text: 'Sessions (Check In - Check Out)', x: margin + 84 },
      { text: 'Regular', x: margin + 356 },
      { text: 'OT', x: margin + 412 },
      { text: 'Daily Total', x: margin + 462 },
    ];
    cols.forEach((c) => {
      targetPage.drawText(c.text, {
        x: c.x,
        y: startY - 15,
        size: 8.5,
        font: fontBold,
        color: WHITE,
      });
    });
    return startY - 22;
  };

  y = drawTableHeader(page, y);

  if (report.dailyRecords.length === 0) {
    page.drawText(`No attendance records found for ${periodLabel}.`, {
      x: margin + 8,
      y: y - 22,
      size: 9.5,
      font: fontRegular,
      color: SLATE_500,
    });
  } else {
    report.dailyRecords.forEach((day, idx) => {
      if (y < 76) {
        page = doc.addPage([595.28, 841.89]);
        y = drawHeaderBanner(
          page,
          fontBold,
          fontRegular,
          `Monthly Attendance Report - ${periodLabel} (Continued)`,
          `${report.employee.fullName} (${report.employee.employeeId})`,
        );
        y = drawTableHeader(page, y);
      }

      const rowHeight = 22;
      if (idx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: y - rowHeight,
          width: contentWidth,
          height: rowHeight,
          color: SLATE_50,
        });
      }

      const sessionsText = day.sessions
        .map((s, sIdx) => `#${sIdx + 1}: ${formatTime(s.checkIn)}-${formatTime(s.checkOut)}`)
        .join(' | ');

      page.drawText(day.date, {
        x: margin + 8,
        y: y - 15,
        size: 8.5,
        font: fontBold,
        color: SLATE_900,
      });
      page.drawText(truncateText(sessionsText, 54), {
        x: margin + 84,
        y: y - 15,
        size: 8,
        font: fontRegular,
        color: SLATE_700,
      });
      page.drawText(`${day.regularHours.toFixed(2)}h`, {
        x: margin + 356,
        y: y - 15,
        size: 8.5,
        font: fontRegular,
        color: SLATE_700,
      });
      page.drawText(`${day.overtimeHours.toFixed(2)}h`, {
        x: margin + 412,
        y: y - 15,
        size: 8.5,
        font: day.overtimeMinutes > 0 ? fontBold : fontRegular,
        color: day.overtimeMinutes > 0 ? AMBER_600 : SLATE_500,
      });
      page.drawText(`${formatDuration(day.totalMinutes)} (${day.totalHours.toFixed(2)}h)`, {
        x: margin + 462,
        y: y - 15,
        size: 8.5,
        font: fontBold,
        color: SLATE_900,
      });

      page.drawLine({
        start: { x: margin, y: y - rowHeight },
        end: { x: margin + contentWidth, y: y - rowHeight },
        thickness: 0.4,
        color: SLATE_200,
      });

      y -= rowHeight;
    });

    // Totals row
    if (y < 76) {
      page = doc.addPage([595.28, 841.89]);
      y = page.getSize().height - 60;
    }
    page.drawRectangle({
      x: margin,
      y: y - 24,
      width: contentWidth,
      height: 24,
      color: AMBER_50,
      borderColor: AMBER_600,
      borderWidth: 0.6,
    });
    page.drawText(
      `MONTHLY TOTAL (${report.summary.totalDaysWorked} days, ${report.summary.totalSessions} sessions)`,
      {
        x: margin + 8,
        y: y - 16,
        size: 8.5,
        font: fontBold,
        color: SLATE_900,
      },
    );
    page.drawText(`${report.summary.regularHours.toFixed(2)}h`, {
      x: margin + 356,
      y: y - 16,
      size: 8.5,
      font: fontBold,
      color: SLATE_900,
    });
    page.drawText(`${report.summary.overtimeHours.toFixed(2)}h`, {
      x: margin + 412,
      y: y - 16,
      size: 8.5,
      font: fontBold,
      color: AMBER_600,
    });
    page.drawText(
      `${formatDuration(report.summary.totalMinutes)} (${report.summary.totalHours.toFixed(2)}h)`,
      {
        x: margin + 462,
        y: y - 16,
        size: 8.5,
        font: fontBold,
        color: SLATE_900,
      },
    );
  }

  drawPageFooters(doc, fontRegular);
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

export async function buildAllEmployeesPdfBuffer(
  report: AllEmployeesMonthlyReport,
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const monthName = MONTH_NAMES[report.period.month - 1] ?? `Month ${report.period.month}`;
  const periodLabel = `${monthName} ${report.period.year}`;

  // A4 Landscape for wide team summary + salary columns
  let page = doc.addPage([841.89, 595.28]);
  const pageWidth = page.getSize().width;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  let y = drawHeaderBanner(
    page,
    fontBold,
    fontRegular,
    `All Employees Attendance & Payroll Summary - ${periodLabel}`,
    `Period: ${report.period.startDate} to ${report.period.endDate} | Standard Day: ${report.standardDailyHours}h | OT Multiplier: ${report.totals.payroll.overtimeMultiplier}x`,
  );

  // Team KPI strip
  const boxHeight = 52;
  page.drawRectangle({
    x: margin,
    y: y - boxHeight,
    width: contentWidth,
    height: boxHeight,
    color: SLATE_50,
    borderColor: SLATE_200,
    borderWidth: 0.75,
  });

  const teamKpis = [
    {
      label: 'EMPLOYEES TRACKED',
      value: `${report.totals.employeesWithAttendance} / ${report.totals.totalEmployees} employees`,
    },
    {
      label: 'TOTAL TEAM HOURS',
      value: `${formatDuration(report.totals.totalMinutes)} (${report.totals.totalHours.toFixed(2)}h)`,
    },
    {
      label: `TOTAL OT (>${report.standardDailyHours}H/DAY)`,
      value: `${formatDuration(report.totals.overtimeMinutes)} (${report.totals.overtimeHours.toFixed(2)}h)`,
    },
    {
      label: 'EST. MONTHLY PAYROLL',
      value: formatMoney(report.totals.payroll.grossPay, report.totals.payroll.currency),
    },
  ];

  const colW = contentWidth / 4;
  teamKpis.forEach((kpi, idx) => {
    const x = margin + idx * colW + 12;
    page.drawText(kpi.label, {
      x,
      y: y - 18,
      size: 7.5,
      font: fontBold,
      color: SLATE_500,
    });
    page.drawText(truncateText(kpi.value, 28), {
      x,
      y: y - 36,
      size: 10.5,
      font: fontBold,
      color: idx === 2 && report.totals.overtimeMinutes > 0 ? AMBER_600 : SLATE_900,
    });
  });

  y -= boxHeight + 16;

  const drawHeader = (targetPage: PDFPage, startY: number): number => {
    targetPage.drawRectangle({
      x: margin,
      y: startY - 22,
      width: contentWidth,
      height: 22,
      color: SLATE_900,
    });
    const cols = [
      { text: 'ID', x: margin + 8 },
      { text: 'Employee Name', x: margin + 68 },
      { text: 'Department', x: margin + 206 },
      { text: 'Days', x: margin + 318 },
      { text: 'Regular', x: margin + 360 },
      { text: 'OT', x: margin + 418 },
      { text: 'Total Hrs', x: margin + 472 },
      { text: `Rate (${report.totals.payroll.currency})`, x: margin + 542 },
      { text: `Est. Gross (${report.totals.payroll.currency})`, x: margin + 642 },
    ];
    cols.forEach((c) => {
      targetPage.drawText(c.text, {
        x: c.x,
        y: startY - 15,
        size: 8.5,
        font: fontBold,
        color: WHITE,
      });
    });
    return startY - 22;
  };

  y = drawHeader(page, y);

  report.employees.forEach((item, idx) => {
    if (y < 76) {
      page = doc.addPage([841.89, 595.28]);
      y = drawHeaderBanner(
        page,
        fontBold,
        fontRegular,
        `All Employees Attendance & Payroll Summary - ${periodLabel} (Continued)`,
        `Period: ${report.period.startDate} to ${report.period.endDate}`,
      );
      y = drawHeader(page, y);
    }

    const rowHeight = 22;
    if (idx % 2 === 1) {
      page.drawRectangle({
        x: margin,
        y: y - rowHeight,
        width: contentWidth,
        height: rowHeight,
        color: SLATE_50,
      });
    }

    page.drawText(item.employee.employeeId, {
      x: margin + 8,
      y: y - 15,
      size: 8.5,
      font: fontBold,
      color: SLATE_900,
    });
    page.drawText(truncateText(item.employee.fullName, 24), {
      x: margin + 68,
      y: y - 15,
      size: 8.5,
      font: fontRegular,
      color: SLATE_900,
    });
    page.drawText(truncateText(item.employee.department, 18), {
      x: margin + 206,
      y: y - 15,
      size: 8.5,
      font: fontRegular,
      color: SLATE_700,
    });
    page.drawText(String(item.daysWorked), {
      x: margin + 318,
      y: y - 15,
      size: 8.5,
      font: fontRegular,
      color: SLATE_700,
    });
    page.drawText(`${item.regularHours.toFixed(2)}h`, {
      x: margin + 360,
      y: y - 15,
      size: 8.5,
      font: fontRegular,
      color: SLATE_700,
    });
    page.drawText(`${item.overtimeHours.toFixed(2)}h`, {
      x: margin + 418,
      y: y - 15,
      size: 8.5,
      font: item.overtimeMinutes > 0 ? fontBold : fontRegular,
      color: item.overtimeMinutes > 0 ? AMBER_600 : SLATE_500,
    });
    page.drawText(`${item.totalHours.toFixed(2)}h`, {
      x: margin + 472,
      y: y - 15,
      size: 8.5,
      font: fontBold,
      color: SLATE_900,
    });
    page.drawText(
      item.salary.hourlyRate > 0 ? `${item.salary.hourlyRate.toLocaleString('en-US')}/hr` : '-',
      {
        x: margin + 542,
        y: y - 15,
        size: 8.5,
        font: fontRegular,
        color: SLATE_700,
      },
    );
    page.drawText(
      item.salary.grossPay > 0
        ? item.salary.grossPay.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : '0.00',
      {
        x: margin + 642,
        y: y - 15,
        size: 8.5,
        font: fontBold,
        color: SLATE_900,
      },
    );

    page.drawLine({
      start: { x: margin, y: y - rowHeight },
      end: { x: margin + contentWidth, y: y - rowHeight },
      thickness: 0.4,
      color: SLATE_200,
    });

    y -= rowHeight;
  });

  // Grand Total row
  if (y < 76) {
    page = doc.addPage([841.89, 595.28]);
    y = page.getSize().height - 60;
  }
  page.drawRectangle({
    x: margin,
    y: y - 24,
    width: contentWidth,
    height: 24,
    color: AMBER_50,
    borderColor: AMBER_600,
    borderWidth: 0.6,
  });
  page.drawText(`GRAND TOTAL (${report.totals.totalEmployees} employees)`, {
    x: margin + 8,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: SLATE_900,
  });
  page.drawText(String(report.totals.totalDaysWorked), {
    x: margin + 318,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: SLATE_900,
  });
  page.drawText(`${report.totals.regularHours.toFixed(2)}h`, {
    x: margin + 360,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: SLATE_900,
  });
  page.drawText(`${report.totals.overtimeHours.toFixed(2)}h`, {
    x: margin + 418,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: AMBER_600,
  });
  page.drawText(`${report.totals.totalHours.toFixed(2)}h`, {
    x: margin + 472,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: SLATE_900,
  });
  page.drawText(formatMoney(report.totals.payroll.grossPay, report.totals.payroll.currency), {
    x: margin + 642,
    y: y - 16,
    size: 8.5,
    font: fontBold,
    color: SLATE_900,
  });

  drawPageFooters(doc, fontRegular);
  const bytes = await doc.save();
  return Buffer.from(bytes);
}
