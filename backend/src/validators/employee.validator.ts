import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export const employeeIdParamSchema = z.object({
  id: z.string().regex(OBJECT_ID_REGEX, 'Invalid employee ID format'),
});

export const createEmployeeSchema = z.object({
  fullName: z
    .string('Full name is required')
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters'),
  email: z
    .string('Email address is required')
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  phone: z
    .string()
    .trim()
    .refine((val) => val === '' || PHONE_REGEX.test(val), 'Please provide a valid phone number')
    .optional()
    .default(''),
  department: z
    .string('Department is required')
    .trim()
    .min(2, 'Department must be at least 2 characters')
    .max(80, 'Department must be at most 80 characters'),
  designation: z
    .string('Designation is required')
    .trim()
    .min(2, 'Designation must be at least 2 characters')
    .max(80, 'Designation must be at most 80 characters'),
});

export const updateEmployeeSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters')
      .optional(),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address').optional(),
    phone: z
      .string()
      .trim()
      .refine((val) => val === '' || PHONE_REGEX.test(val), 'Please provide a valid phone number')
      .optional(),
    department: z
      .string()
      .trim()
      .min(2, 'Department must be at least 2 characters')
      .max(80, 'Department must be at most 80 characters')
      .optional(),
    designation: z
      .string()
      .trim()
      .min(2, 'Designation must be at least 2 characters')
      .max(80, 'Designation must be at most 80 characters')
      .optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'At least one field must be provided to update',
  });

export const listEmployeesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
