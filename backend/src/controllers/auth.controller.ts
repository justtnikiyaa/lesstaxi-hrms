import { NextFunction, Request, Response } from 'express';
import { User } from '../models';
import { AppError } from '../utils/AppError';
import { signAccessToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { ChangePasswordInput, LoginInput, UpdateProfileInput } from '../validators/auth.validator';

function formatUserResponse(user: {
  _id: { toString(): string };
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: string;
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: Date;
}) {
  return {
    id: user._id.toString(),
    employeeId: user.employeeId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    department: user.department,
    designation: user.designation,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as LoginInput;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError(
        'Your account has been deactivated. Contact an administrator.',
        403,
        'ACCOUNT_DEACTIVATED',
      );
    }

    const token = signAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });

    res.status(200).json({
      success: true,
      data: {
        token,
        mustChangePassword: user.mustChangePassword,
        user: formatUserResponse(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { currentPassword, newPassword } = req.body as ChangePasswordInput;

    const user = await User.findById(req.user.userId).select('+passwordHash');
    if (!user) {
      throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
    }

    const isCurrentValid = await verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
    }

    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Password updated successfully',
        mustChangePassword: false,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: {
        user: formatUserResponse(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { fullName, phone } = req.body as UpdateProfileInput;

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
    }

    user.fullName = fullName;
    if (phone !== undefined) {
      user.phone = phone;
    }
    await user.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Profile updated successfully',
        user: formatUserResponse(user),
      },
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: {
      message: 'Logged out successfully',
    },
  });
}
