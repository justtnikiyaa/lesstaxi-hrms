import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { Attendance, User } from '../models';
import { AppError } from '../utils/AppError';
import { getDateKey, getMonthDateRange } from '../utils/attendance';
import {
  buildAllEmployeesExcelBuffer,
  buildAllEmployeesMonthlyReport,
  calculateSalaryBreakdown,
} from '../utils/attendanceReport';
import {
  buildAllEmployeesPdfBuffer,
  buildSingleEmployeePdfBuffer,
  type SingleEmployeePdfReport,
} from '../utils/pdfReport';
import { AllEmployeesReportQuery, AttendanceReportQuery } from '../validators/report.validator';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function msToMinutes(ms: number): number {
  return Math.round(ms / 60000);
}

function msToHours(ms: number): number {
  return Number((ms / 3600000).toFixed(2));
}

async function computeSingleEmployeeReport(
  employeeId: string,
  month: number,
  year: number,
): Promise<SingleEmployeePdfReport & { employee: { id: string } }> {
  const employeeLookup = OBJECT_ID_REGEX.test(employeeId)
    ? { _id: employeeId, role: 'employee' as const }
    : { employeeId: employeeId.toUpperCase(), role: 'employee' as const };

  const employee = await User.findOne(employeeLookup).select(
    'employeeId fullName email department designation hourlyRate isActive',
  );
  if (!employee) {
    throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
  }

  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const { startDate, endDate } = getMonthDateRange(monthKey);

  const docs = await Attendance.find({
    userId: employee._id,
    date: { $gte: startDate, $lte: endDate },
  }).sort({ date: 1 });

  const standardDailyHours = env.standardWorkHoursPerDay;
  const standardDailyMs = standardDailyHours * 3600000;

  let monthTotalMs = 0;
  let monthRegularMs = 0;
  let monthOvertimeMs = 0;
  let totalSessions = 0;
  let openSessionsCount = 0;

  const dailyRecords = docs.map((doc) => {
    let dayTotalMs = 0;
    let hasOpenSession = false;

    const sessions = doc.sessions.map((session) => {
      totalSessions += 1;

      if (!session.checkOut) {
        hasOpenSession = true;
        openSessionsCount += 1;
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

    monthTotalMs += dayTotalMs;
    monthRegularMs += dayRegularMs;
    monthOvertimeMs += dayOvertimeMs;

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

  const regularHours = msToHours(monthRegularMs);
  const overtimeHours = msToHours(monthOvertimeMs);
  const totalHours = msToHours(monthTotalMs);
  const hourlyRate = Number(employee.hourlyRate ?? 0);
  const salary = calculateSalaryBreakdown(regularHours, overtimeHours, hourlyRate);

  return {
    employee: {
      id: employee._id.toString(),
      employeeId: employee.employeeId,
      fullName: employee.fullName,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      hourlyRate,
      isActive: employee.isActive,
    },
    period: {
      month,
      year,
      monthKey,
      startDate,
      endDate,
    },
    dailyRecords,
    summary: {
      standardDailyHours,
      totalDaysWorked: dailyRecords.length,
      totalSessions,
      openSessionsCount,
      totalMinutes: msToMinutes(monthTotalMs),
      totalHours,
      regularMinutes: msToMinutes(monthRegularMs),
      regularHours,
      overtimeMinutes: msToMinutes(monthOvertimeMs),
      overtimeHours,
      salary,
    },
  };
}

export async function getAdminDashboardStats(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const now = new Date();
    const todayKey = getDateKey(now, env.appTimezone);
    const [yearStr, monthStr] = todayKey.split('-');
    const currentYear = Number(yearStr);
    const currentMonth = Number(monthStr);

    // Build last 7 calendar dates in company timezone
    const last7Keys: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      last7Keys.push(getDateKey(d, env.appTimezone));
    }

    const [employees, todayDocs, recentDocs, monthReport] = await Promise.all([
      User.find({ role: 'employee' }).select('isActive mustChangePassword'),
      Attendance.find({ date: todayKey }),
      Attendance.find({ date: { $gte: last7Keys[0], $lte: todayKey } }),
      buildAllEmployeesMonthlyReport({ month: currentMonth, year: currentYear, status: 'all' }),
    ]);

    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e) => e.isActive).length;
    const inactiveEmployees = totalEmployees - activeEmployees;
    const pendingPasswordReset = employees.filter((e) => e.isActive && e.mustChangePassword).length;

    const presentToday = todayDocs.length;
    const checkedInNow = todayDocs.filter((doc) =>
      doc.sessions.some((s) => s.checkOut === null),
    ).length;

    const standardDailyMs = env.standardWorkHoursPerDay * 3600000;
    const dailyMap = new Map<
      string,
      { regularMs: number; overtimeMs: number; totalMs: number; employeesPresent: number }
    >();
    for (const key of last7Keys) {
      dailyMap.set(key, { regularMs: 0, overtimeMs: 0, totalMs: 0, employeesPresent: 0 });
    }

    for (const doc of recentDocs) {
      const bucket = dailyMap.get(doc.date);
      if (!bucket) continue;

      let dayMs = 0;
      for (const s of doc.sessions) {
        if (s.checkOut) {
          dayMs += Math.max(0, s.checkOut.getTime() - s.checkIn.getTime());
        }
      }

      bucket.employeesPresent += 1;
      bucket.totalMs += dayMs;
      bucket.regularMs += Math.min(dayMs, standardDailyMs);
      bucket.overtimeMs += Math.max(0, dayMs - standardDailyMs);
    }

    const last7Days = last7Keys.map((dateKey) => {
      const bucket = dailyMap.get(dateKey)!;
      const [y, m, d] = dateKey.split('-').map(Number);
      const label = new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        weekday: 'short',
        day: 'numeric',
      }).format(new Date(Date.UTC(y, m - 1, d, 12, 0, 0)));

      return {
        date: dateKey,
        label,
        employeesPresent: bucket.employeesPresent,
        regularHours: msToHours(bucket.regularMs),
        overtimeHours: msToHours(bucket.overtimeMs),
        totalHours: msToHours(bucket.totalMs),
      };
    });

    res.status(200).json({
      success: true,
      data: {
        todayDate: todayKey,
        period: monthReport.period,
        workforce: {
          totalEmployees,
          activeEmployees,
          inactiveEmployees,
          pendingPasswordReset,
        },
        today: {
          presentToday,
          checkedInNow,
        },
        month: {
          totalHours: monthReport.totals.totalHours,
          regularHours: monthReport.totals.regularHours,
          overtimeHours: monthReport.totals.overtimeHours,
          totalSessions: monthReport.totals.totalSessions,
          payroll: monthReport.totals.payroll,
        },
        last7Days,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyAttendanceReport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { employeeId, month, year } = req.query as unknown as AttendanceReportQuery;
    const data = await computeSingleEmployeeReport(employeeId, month, year);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function exportSingleEmployeeAttendancePdf(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { employeeId, month, year } = req.query as unknown as AttendanceReportQuery;
    const report = await computeSingleEmployeeReport(employeeId, month, year);
    const pdfBuffer = await buildSingleEmployeePdfBuffer(report);

    const filename = `attendance-${report.employee.employeeId}-${report.period.monthKey}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function getAllEmployeesAttendanceSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { month, year, status } = req.query as unknown as AllEmployeesReportQuery;
    const report = await buildAllEmployeesMonthlyReport({ month, year, status });

    res.status(200).json({
      success: true,
      data: {
        period: report.period,
        standardDailyHours: report.standardDailyHours,
        employees: report.employees.map(({ dailyRecords: _dailyRecords, ...rest }) => rest),
        totals: report.totals,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportAllEmployeesAttendanceExcel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { month, year, status } = req.query as unknown as AllEmployeesReportQuery;
    const report = await buildAllEmployeesMonthlyReport({ month, year, status });
    const excelBuffer = await buildAllEmployeesExcelBuffer(report);

    const filename = `lesstaxi-attendance-${report.period.monthKey}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(excelBuffer);
  } catch (err) {
    next(err);
  }
}

export async function exportAllEmployeesAttendancePdf(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { month, year, status } = req.query as unknown as AllEmployeesReportQuery;
    const report = await buildAllEmployeesMonthlyReport({ month, year, status });
    const pdfBuffer = await buildAllEmployeesPdfBuffer(report);

    const filename = `lesstaxi-attendance-${report.period.monthKey}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}
