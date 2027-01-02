import { Router } from 'express';
import {
  exportAllEmployeesAttendanceExcel,
  exportAllEmployeesAttendancePdf,
  exportSingleEmployeeAttendancePdf,
  getAdminDashboardStats,
  getAllEmployeesAttendanceSummary,
  getMonthlyAttendanceReport,
} from '../controllers/report.controller';
import { authenticate, requirePasswordChanged, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { emptyQuerySchema } from '../validators/common.validator';
import {
  allEmployeesReportQuerySchema,
  attendanceReportQuerySchema,
} from '../validators/report.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, requireRole('super_admin', 'admin'));

router.get('/dashboard', validate(emptyQuerySchema, 'query'), getAdminDashboardStats);

router.get(
  '/attendance',
  validate(attendanceReportQuerySchema, 'query'),
  getMonthlyAttendanceReport,
);
router.get(
  '/attendance/pdf',
  validate(attendanceReportQuerySchema, 'query'),
  exportSingleEmployeeAttendancePdf,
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
router.get(
  '/attendance/export-pdf',
  validate(allEmployeesReportQuerySchema, 'query'),
  exportAllEmployeesAttendancePdf,
);

export default router;
