export interface Employee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate: number;
  role: 'employee' | 'admin';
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

export interface EmailDeliveryResult {
  sent: boolean;
  configured: boolean;
  message: string;
}

export interface CreateEmployeeData {
  employee: Employee;
  temporaryPassword: string;
  emailDelivery?: EmailDeliveryResult;
}
