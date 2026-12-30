import { UserRole } from '../models';

export interface AuthenticatedUser {
  userId: string;
  employeeId: string;
  email: string;
  fullName: string;
  role: UserRole;
  mustChangePassword: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}
