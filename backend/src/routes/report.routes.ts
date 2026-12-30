import { Router } from 'express';
import { getMonthlyAttendanceReport } from '../controllers/report.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { attendanceReportQuerySchema } from '../validators/report.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, requireRole('admin'));

router.get(
  '/attendance',
  validate(attendanceReportQuerySchema, 'query'),
  getMonthlyAttendanceReport,
);

export default router;
