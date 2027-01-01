import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { Attendance } from '../models';
import { AppError } from '../utils/AppError';
import {
  formatAttendanceRecord,
  getDateKey,
  getMonthDateRange,
  minutesToHours,
} from '../utils/attendance';
import { AttendanceHistoryQuery } from '../validators/attendance.validator';

export async function checkIn(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const userId = req.user.userId;
    const now = new Date();
    const today = getDateKey(now);

    let attendance = await Attendance.findOne({ userId, date: today });

    if (attendance) {
      const hasOpenSession = attendance.sessions.some((s) => s.checkOut === null);
      if (hasOpenSession) {
        throw new AppError(
          'You are already checked in. Please check out before starting a new session.',
          400,
          'ALREADY_CHECKED_IN',
        );
      }
      attendance.sessions.push({ checkIn: now, checkOut: null });
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        userId,
        date: today,
        sessions: [{ checkIn: now, checkOut: null }],
      });
    }

    const formatted = formatAttendanceRecord(attendance, today);
    const latestSession = formatted.sessions[formatted.sessions.length - 1];

    res.status(201).json({
      success: true,
      data: {
        message: 'Checked in successfully',
        session: latestSession,
        attendance: formatted,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkOut(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const userId = req.user.userId;
    const now = new Date();
    const today = getDateKey(now);

    const attendance = await Attendance.findOne({ userId, date: today });
    if (!attendance) {
      throw new AppError(
        'You do not have an active check-in session for today.',
        400,
        'NOT_CHECKED_IN',
      );
    }

    const openSession = attendance.sessions.find((s) => s.checkOut === null);
    if (!openSession) {
      throw new AppError(
        'You do not have an active check-in session to check out from.',
        400,
        'NOT_CHECKED_IN',
      );
    }

    // Ensure checkOut is strictly after checkIn even if called within the same millisecond.
    openSession.checkOut =
      now.getTime() > openSession.checkIn.getTime()
        ? now
        : new Date(openSession.checkIn.getTime() + 1);

    await attendance.save();

    const formatted = formatAttendanceRecord(attendance, today);
    const closedSession = formatted.sessions.find((s) => s.id === openSession._id.toString());

    res.status(200).json({
      success: true,
      data: {
        message: 'Checked out successfully',
        session: closedSession,
        attendance: formatted,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getTodayAttendance(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const today = getDateKey(new Date());
    const attendance = await Attendance.findOne({ userId: req.user.userId, date: today });

    res.status(200).json({
      success: true,
      data: {
        attendance: formatAttendanceRecord(attendance, today),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceHistory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { startDate, endDate, month, limit } = req.query as unknown as AttendanceHistoryQuery;

    // Always scope strictly to the authenticated employee's own userId.
    const filter: Record<string, unknown> = { userId: req.user.userId };
    const dateRange: Record<string, string> = {};

    if (month) {
      const range = getMonthDateRange(month);
      dateRange.$gte = range.startDate;
      dateRange.$lte = range.endDate;
    } else {
      if (startDate) dateRange.$gte = startDate;
      if (endDate) dateRange.$lte = endDate;
    }

    if (Object.keys(dateRange).length > 0) {
      filter.date = dateRange;
    }

    const docs = await Attendance.find(filter).sort({ date: -1 }).limit(limit);
    const records = docs.map((doc) => formatAttendanceRecord(doc, doc.date));
    const totalMinutes = records.reduce((sum, r) => sum + r.totalMinutes, 0);
    const regularMinutes = records.reduce((sum, r) => sum + r.regularMinutes, 0);
    const overtimeMinutes = records.reduce((sum, r) => sum + r.overtimeMinutes, 0);

    res.status(200).json({
      success: true,
      data: {
        records,
        summary: {
          standardDailyHours: env.standardWorkHoursPerDay,
          totalDays: records.length,
          totalMinutes,
          totalHours: minutesToHours(totalMinutes),
          regularMinutes,
          regularHours: minutesToHours(regularMinutes),
          overtimeMinutes,
          overtimeHours: minutesToHours(overtimeMinutes),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
