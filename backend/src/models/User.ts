import { Schema, model } from 'mongoose';
import { getNextSequence } from './Counter';

export const USER_ROLES = ['super_admin', 'admin', 'employee'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate: number;
  role: UserRole;
  passwordHash: string;
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EMPLOYEE_ID_PREFIX = 'EMP';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new Schema<IUser>(
  {
    // Generated in the pre-validate hook below; cannot be changed once set.
    employeeId: {
      type: String,
      unique: true,
      immutable: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Email address is invalid'],
    },
    phone: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    hourlyRate: {
      type: Number,
      default: 0,
      min: [0, 'Hourly rate cannot be negative'],
    },
    role: {
      type: String,
      enum: { values: USER_ROLES, message: 'Role must be super_admin, admin, or employee' },
      default: 'employee',
      required: true,
    },
    // Never returned by queries unless explicitly requested with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    mustChangePassword: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// `unique: true` on email and employeeId already creates unique indexes for them.
// Extra index to support searching/sorting the employee list by name.
userSchema.index({ fullName: 1 });
userSchema.index({ role: 1, isActive: 1 });

userSchema.pre('validate', async function () {
  if (this.isNew && !this.employeeId) {
    const seq = await getNextSequence('employeeId');
    this.employeeId = `${EMPLOYEE_ID_PREFIX}${String(seq).padStart(4, '0')}`;
  }
});

export const User = model<IUser>('User', userSchema);
