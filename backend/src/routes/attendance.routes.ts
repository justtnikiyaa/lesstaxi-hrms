import { Router } from 'express';
import {
  checkIn,
  checkOut,
  getAttendanceHistory,
  getTodayAttendance,
} from '../controllers/attendance.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { attendanceHistoryQuerySchema } from '../validators/attendance.validator';

const router = Router();

// All self-service attendance endpoints are restricted to authenticated employees
// who have completed their initial password change.
router.use(authenticate, requirePasswordChanged, requireRole('employee'));

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/today', getTodayAttendance);
router.get('/history', validate(attendanceHistoryQuerySchema, 'query'), getAttendanceHistory);

export default router;
