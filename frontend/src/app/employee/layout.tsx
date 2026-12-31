import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { EmployeeNavbar } from '@/components/employee/EmployeeNavbar';
import { getCurrentUser } from '@/lib/serverAuth';

export const instant = false;

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/change-password');
  if (user.role !== 'employee') redirect('/admin/dashboard');

  return <EmployeeNavbar user={user}>{children}</EmployeeNavbar>;
}
