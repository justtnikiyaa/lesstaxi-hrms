import { EmployeeTable } from '@/components/admin/EmployeeTable';
import { fetchBackendServer } from '@/lib/backendProxy';
import type { EmployeeListData } from '@/types/employee';

export const instant = false;

export default async function AdminDashboardPage() {
  const data = await fetchBackendServer<EmployeeListData>('/employees');
  const initialEmployees = data?.employees ?? [];

  return <EmployeeTable initialEmployees={initialEmployees} />;
}
