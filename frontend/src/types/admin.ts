export interface AdminAccount {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: 'admin';
  mustChangePassword: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAdminPayload {
  fullName: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
}

export type UpdateAdminPayload = Partial<CreateAdminPayload>;

export interface AdminListData {
  admins: AdminAccount[];
  total: number;
}

export interface CreateAdminData {
  admin: AdminAccount;
  temporaryPassword: string;
}
