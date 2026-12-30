import { z } from 'zod';
import { isValidDateKey } from '../utils/attendance';

const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const dateKeySchema = z
  .string()
  .trim()
  .refine(isValidDateKey, 'Date must be a valid calendar date in YYYY-MM-DD format');

export const attendanceHistoryQuerySchema = z
  .object({
    startDate: dateKeySchema.optional(),
    endDate: dateKeySchema.optional(),
    month: z.string().trim().regex(MONTH_KEY_REGEX, 'Month must be in YYYY-MM format').optional(),
    limit: z.coerce
      .number()
      .int('Limit must be an integer')
      .min(1, 'Limit must be at least 1')
      .max(100, 'Limit cannot exceed 100')
      .optional()
      .default(31),
  })
  .refine((data) => !(data.startDate && data.endDate && data.startDate > data.endDate), {
    message: 'startDate cannot be after endDate',
    path: ['startDate'],
  });

export type AttendanceHistoryQuery = z.infer<typeof attendanceHistoryQuerySchema>;
