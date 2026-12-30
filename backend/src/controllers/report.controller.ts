import { NextFunction, Request, Response } from 'express';
import { Attendance, User } from '../models';
import { AppError } from '../utils/AppError';
import { getMonthDateRange } from '../utils/attendance';
import { AttendanceReportQuery } from '../validators/report.validator';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function msToMinutes(ms: number): number {
  return Math.round(ms / 60000);
}

function msToHours(ms: number): number {
  return Number((ms / 3600000).toFixed(2));
}

export async function getMonthlyAttendanceReport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { employeeId, month, year } = req.query as unknown as AttendanceReportQuery;

    const employeeLookup = OBJECT_ID_REGEX.test(employeeId)
      ? { _id: employeeId, role: 'employee' as const }
      : { employeeId: employeeId.toUpperCase(), role: 'employee' as const };

    const employee = await User.findOne(employeeLookup).select(
      'employeeId fullName email department designation isActive',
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

    let monthTotalMs = 0;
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

      monthTotalMs += dayTotalMs;

      return {
        date: doc.date,
        sessions,
        hasOpenSession,
        totalMinutes: msToMinutes(dayTotalMs),
        totalHours: msToHours(dayTotalMs),
      };
    });

    res.status(200).json({
      success: true,
      data: {
        employee: {
          id: employee._id.toString(),
          employeeId: employee.employeeId,
          fullName: employee.fullName,
          email: employee.email,
          department: employee.department,
          designation: employee.designation,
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
          totalDaysWorked: dailyRecords.length,
          totalSessions,
          openSessionsCount,
          totalMinutes: msToMinutes(monthTotalMs),
          totalHours: msToHours(monthTotalMs),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
