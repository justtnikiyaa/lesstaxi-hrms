import { Router } from 'express';
import {
  exportAllEmployeesAttendanceExcel,
  getAllEmployeesAttendanceSummary,
  getMonthlyAttendanceReport,
} from '../controllers/report.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  allEmployeesReportQuerySchema,
  attendanceReportQuerySchema,
} from '../validators/report.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, requireRole('admin'));

router.get(
  '/attendance',
  validate(attendanceReportQuerySchema, 'query'),
  getMonthlyAttendanceReport,
);
router.get(
  '/attendance/summary',
  validate(allEmployeesReportQuerySchema, 'query'),
  getAllEmployeesAttendanceSummary,
);
router.get(
  '/attendance/export',
  validate(allEmployeesReportQuerySchema, 'query'),
  exportAllEmployeesAttendanceExcel,
);

export default router;
