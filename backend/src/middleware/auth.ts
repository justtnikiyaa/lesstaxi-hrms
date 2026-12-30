import { NextFunction, Request, Response } from 'express';
import { User, UserRole } from '../models';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

/**
 * Verifies the Bearer JWT, loads the user from MongoDB to confirm the account
 * still exists and is active, and attaches req.user.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.userId).select(
      'employeeId email fullName role isActive mustChangePassword',
    );
    if (!user) {
      throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
    }
    if (!user.isActive) {
      throw new AppError(
        'Your account has been deactivated. Contact an administrator.',
        403,
        'ACCOUNT_DEACTIVATED',
      );
    }

    req.user = {
      userId: user._id.toString(),
      employeeId: user.employeeId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts a route to users holding one of the allowed roles.
 * Must be placed after `authenticate`.
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
      return;
    }
    next();
  };
}

/**
 * Blocks access to business routes while an employee still has mustChangePassword = true.
 * Keep this off /api/auth/change-password, /api/auth/me, and /api/auth/logout.
 */
export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }
  if (req.user.mustChangePassword) {
    next(
      new AppError(
        'You must change your temporary password before continuing',
        403,
        'PASSWORD_CHANGE_REQUIRED',
      ),
    );
    return;
  }
  next();
}
