import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const EMPLOYEE_CODE_REGEX = /^EMP\d+$/i;

export const attendanceReportQuerySchema = z.object({
  employeeId: z
    .string('employeeId is required')
    .trim()
    .min(1, 'employeeId is required')
    .refine(
      (val) => OBJECT_ID_REGEX.test(val) || EMPLOYEE_CODE_REGEX.test(val),
      'employeeId must be a valid user ID or employee code (e.g. EMP0002)',
    ),
  month: z.coerce
    .number()
    .int('Month must be an integer')
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12'),
  year: z.coerce
    .number()
    .int('Year must be an integer')
    .min(2000, 'Year must be 2000 or later')
    .max(2100, 'Year must be 2100 or earlier'),
});

export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;
