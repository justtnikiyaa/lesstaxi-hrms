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

export const adminIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid admin ID format'),
});

export const createAdminSchema = z.object({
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
  department: sanitizedOptionalText('Department', 2, 80).default('Administration'),
  designation: sanitizedOptionalText('Designation', 2, 80).default('HR Administrator'),
});

export const updateAdminSchema = z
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
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'At least one field must be provided to update',
  });

export const listAdminsQuerySchema = z.object({
  search: z.string().transform(sanitizePlainText).pipe(z.string().max(100)).optional(),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;
export type ListAdminsQuery = z.infer<typeof listAdminsQuerySchema>;
