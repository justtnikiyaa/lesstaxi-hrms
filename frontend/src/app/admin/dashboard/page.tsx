import { DashboardOverview } from '@/components/admin/DashboardOverview';
import { EmployeeTable } from '@/components/admin/EmployeeTable';
import { fetchBackendServer } from '@/lib/backendProxy';
import type { EmployeeListData } from '@/types/employee';
import type { AdminDashboardStatsData } from '@/types/report';

export const instant = false;

export default async function AdminDashboardPage() {
  const [employeeData, dashboardStats] = await Promise.all([
    fetchBackendServer<EmployeeListData>('/employees'),
    fetchBackendServer<AdminDashboardStatsData>('/reports/dashboard'),
  ]);

  const initialEmployees = employeeData?.employees ?? [];

  return (
    <div className="space-y-8">
      <DashboardOverview stats={dashboardStats} />
      <EmployeeTable initialEmployees={initialEmployees} />
    </div>
  );
}
