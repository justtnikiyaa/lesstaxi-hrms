import { z } from 'zod';
import { sanitizePlainText } from '../utils/sanitize';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

const sanitizedRequiredText = (label: string, min: number, max: number) =>
  z
    .string(`${label} is required`)
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    );

const sanitizedOptionalText = (label: string, min: number, max: number) =>
  z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    )
    .optional();

export const employeeIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid employee ID format'),
});

export const createEmployeeSchema = z.object({
  fullName: sanitizedRequiredText('Full name', 2, 100),
  email: z
    .string('Email address is required')
    .trim()
    .toLowerCase()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address'),
  phone: z
    .string()
    .transform(sanitizePlainText)
    .refine((val) => val === '' || PHONE_REGEX.test(val), 'Please provide a valid phone number')
    .optional()
    .default(''),
  department: sanitizedRequiredText('Department', 2, 80),
  designation: sanitizedRequiredText('Designation', 2, 80),
  hourlyRate: z.coerce
    .number('Hourly rate must be a number')
    .min(0, 'Hourly rate cannot be negative')
    .max(1000000, 'Hourly rate is too large')
    .optional()
    .default(0),
});

export const updateEmployeeSchema = z
  .object({
    fullName: sanitizedOptionalText('Full name', 2, 100),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'Email address is too long')
      .email('Please provide a valid email address')
      .optional(),
    phone: z
      .string()
      .transform(sanitizePlainText)
      .refine((val) => val === '' || PHONE_REGEX.test(val), 'Please provide a valid phone number')
      .optional(),
    department: sanitizedOptionalText('Department', 2, 80),
    designation: sanitizedOptionalText('Designation', 2, 80),
    hourlyRate: z.coerce
      .number('Hourly rate must be a number')
      .min(0, 'Hourly rate cannot be negative')
      .max(1000000, 'Hourly rate is too large')
      .optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'At least one field must be provided to update',
  });

export const listEmployeesQuerySchema = z.object({
  search: z.string().transform(sanitizePlainText).pipe(z.string().max(100)).optional(),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
