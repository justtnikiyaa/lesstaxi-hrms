import { NextFunction, Request, Response } from 'express';
import { User } from '../models';
import { AppError } from '../utils/AppError';
import { hashPassword } from '../utils/password';
import { generateTempPassword } from '../utils/tempPassword';
import { CreateAdminInput, ListAdminsQuery, UpdateAdminInput } from '../validators/admin.validator';

function formatAdmin(user: {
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
  updatedAt: Date;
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
    updatedAt: user.updatedAt,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { fullName, email, phone, department, designation } = req.body as CreateAdminInput;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'DUPLICATE_EMAIL');
    }

    const temporaryPassword = generateTempPassword(10);
    const passwordHash = await hashPassword(temporaryPassword);

    const admin = await User.create({
      fullName,
      email,
      phone,
      department: department ?? 'Administration',
      designation: designation ?? 'HR Administrator',
      role: 'admin',
      passwordHash,
      mustChangePassword: true,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      data: {
        admin: formatAdmin(admin),
        temporaryPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdmins(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, status } = req.query as unknown as ListAdminsQuery;

    const filter: Record<string, unknown> = { role: 'admin' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search && search.length > 0) {
      const escaped = escapeRegex(search);
      filter.$or = [
        { fullName: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }

    const admins = await User.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        admins: admins.map(formatAdmin),
        total: admins.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
    if (!admin) {
      throw new AppError('Admin account not found', 404, 'ADMIN_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: {
        admin: formatAdmin(admin),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const updates = req.body as UpdateAdminInput;

    const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
    if (!admin) {
      throw new AppError('Admin account not found', 404, 'ADMIN_NOT_FOUND');
    }

    if (updates.email && updates.email !== admin.email) {
      const existing = await User.findOne({ email: updates.email, _id: { $ne: admin._id } });
      if (existing) {
        throw new AppError('An account with this email already exists', 409, 'DUPLICATE_EMAIL');
      }
      admin.email = updates.email;
    }

    if (updates.fullName !== undefined) admin.fullName = updates.fullName;
    if (updates.phone !== undefined) admin.phone = updates.phone;
    if (updates.department !== undefined) admin.department = updates.department;
    if (updates.designation !== undefined) admin.designation = updates.designation;

    await admin.save();

    res.status(200).json({
      success: true,
      data: {
        admin: formatAdmin(admin),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deactivateAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (req.user?.userId === req.params.id) {
      throw new AppError(
        'You cannot deactivate your own account',
        400,
        'SELF_DEACTIVATE_FORBIDDEN',
      );
    }

    const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
    if (!admin) {
      throw new AppError('Admin account not found', 404, 'ADMIN_NOT_FOUND');
    }

    if (!admin.isActive) {
      throw new AppError('Admin account is already deactivated', 400, 'ALREADY_DEACTIVATED');
    }

    admin.isActive = false;
    await admin.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Admin account deactivated successfully',
        admin: formatAdmin(admin),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function activateAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
    if (!admin) {
      throw new AppError('Admin account not found', 404, 'ADMIN_NOT_FOUND');
    }

    if (admin.isActive) {
      throw new AppError('Admin account is already active', 400, 'ALREADY_ACTIVE');
    }

    admin.isActive = true;
    await admin.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Admin account reactivated successfully',
        admin: formatAdmin(admin),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetAdminPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (req.user?.userId === req.params.id) {
      throw new AppError(
        'Use the change password flow to update your own password',
        400,
        'SELF_RESET_FORBIDDEN',
      );
    }

    const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
    if (!admin) {
      throw new AppError('Admin account not found', 404, 'ADMIN_NOT_FOUND');
    }

    const temporaryPassword = generateTempPassword(10);
    admin.passwordHash = await hashPassword(temporaryPassword);
    admin.mustChangePassword = true;
    await admin.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Temporary password regenerated successfully',
        admin: formatAdmin(admin),
        temporaryPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}
