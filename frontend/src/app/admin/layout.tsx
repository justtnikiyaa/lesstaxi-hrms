import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { getCurrentUser } from '@/lib/serverAuth';

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/change-password');
  if (user.role !== 'admin') redirect('/employee/dashboard');

  return <AdminSidebar user={user}>{children}</AdminSidebar>;
}
