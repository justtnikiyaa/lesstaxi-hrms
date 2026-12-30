import { NextFunction, Request, Response } from 'express';
import { Attendance } from '../models';
import { AppError } from '../utils/AppError';
import { formatAttendanceRecord, getDateKey } from '../utils/attendance';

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
