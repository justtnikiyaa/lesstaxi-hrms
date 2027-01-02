import { z } from 'zod';

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export const loginSchema = z.object({
  email: z
    .string('Email address is required')
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z.string('Password is required').min(1, 'Password is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string('Current password is required')
      .min(1, 'Current password is required'),
    newPassword: z
      .string('New password is required')
      .min(8, 'New password must be at least 8 characters long')
      .max(128, 'New password must be at most 128 characters long')
      .regex(/[A-Za-z]/, 'New password must contain at least one letter')
      .regex(/\d/, 'New password must contain at least one number'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });

export const updateProfileSchema = z.object({
  fullName: z
    .string('Full name is required')
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be at most 100 characters'),
  phone: z
    .string()
    .trim()
    .refine((val) => val === '' || PHONE_REGEX.test(val), 'Please provide a valid phone number')
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
