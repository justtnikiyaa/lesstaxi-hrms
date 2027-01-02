import { NextFunction, Request, Response } from 'express';
import { User } from '../models';
import { AppError } from '../utils/AppError';
import { hashPassword } from '../utils/password';
import { generateTempPassword } from '../utils/tempPassword';
import {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
} from '../validators/employee.validator';

function formatEmployee(user: {
  _id: { toString(): string };
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate?: number;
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
    hourlyRate: Number(user.hourlyRate ?? 0),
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

export async function createEmployee(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { fullName, email, phone, department, designation, hourlyRate } =
      req.body as CreateEmployeeInput;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'DUPLICATE_EMAIL');
    }

    const temporaryPassword = generateTempPassword(10);
    const passwordHash = await hashPassword(temporaryPassword);

    const employee = await User.create({
      fullName,
      email,
      phone,
      department,
      designation,
      hourlyRate: hourlyRate ?? 0,
      role: 'employee',
      passwordHash,
      mustChangePassword: true,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      data: {
        employee: formatEmployee(employee),
        temporaryPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listEmployees(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { search, status } = req.query as unknown as ListEmployeesQuery;

    const filter: Record<string, unknown> = { role: 'employee' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search && search.length > 0) {
      filter.fullName = { $regex: escapeRegex(search), $options: 'i' };
    }

    const employees = await User.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        employees: employees.map(formatEmployee),
        total: employees.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmployeeById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: {
        employee: formatEmployee(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEmployee(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const updates = req.body as UpdateEmployeeInput;

    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
    }

    if (updates.email && updates.email !== employee.email) {
      const existing = await User.findOne({ email: updates.email, _id: { $ne: employee._id } });
      if (existing) {
        throw new AppError('An account with this email already exists', 409, 'DUPLICATE_EMAIL');
      }
      employee.email = updates.email;
    }

    if (updates.fullName !== undefined) employee.fullName = updates.fullName;
    if (updates.phone !== undefined) employee.phone = updates.phone;
    if (updates.department !== undefined) employee.department = updates.department;
    if (updates.designation !== undefined) employee.designation = updates.designation;
    if (updates.hourlyRate !== undefined) employee.hourlyRate = updates.hourlyRate;

    await employee.save();

    res.status(200).json({
      success: true,
      data: {
        employee: formatEmployee(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deactivateEmployee(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
    }

    if (!employee.isActive) {
      throw new AppError('Employee is already deactivated', 400, 'ALREADY_DEACTIVATED');
    }

    employee.isActive = false;
    await employee.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Employee deactivated successfully',
        employee: formatEmployee(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function activateEmployee(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
    }

    if (employee.isActive) {
      throw new AppError('Employee is already active', 400, 'ALREADY_ACTIVE');
    }

    employee.isActive = true;
    await employee.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Employee reactivated successfully',
        employee: formatEmployee(employee),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetEmployeePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const employee = await User.findOne({ _id: req.params.id, role: 'employee' });
    if (!employee) {
      throw new AppError('Employee not found', 404, 'EMPLOYEE_NOT_FOUND');
    }

    const temporaryPassword = generateTempPassword(10);
    employee.passwordHash = await hashPassword(temporaryPassword);
    employee.mustChangePassword = true;
    await employee.save();

    res.status(200).json({
      success: true,
      data: {
        message: 'Temporary password regenerated successfully',
        employee: formatEmployee(employee),
        temporaryPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}
