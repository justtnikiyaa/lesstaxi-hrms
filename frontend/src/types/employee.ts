export interface Employee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate: number;
  role: 'super_admin' | 'admin' | 'employee';
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeePayload {
  fullName: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  hourlyRate?: number;
}

export type UpdateEmployeePayload = Partial<CreateEmployeePayload>;

export interface EmployeeListData {
  employees: Employee[];
  total: number;
}

export interface CreateEmployeeData {
  employee: Employee;
  temporaryPassword: string;
}
