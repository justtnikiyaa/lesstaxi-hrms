import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AdminNavbar } from '@/components/admin/AdminNavbar';
import { getCurrentUser } from '@/lib/serverAuth';

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/change-password');
  if (user.role !== 'admin') redirect('/employee/dashboard');

  return <AdminNavbar user={user}>{children}</AdminNavbar>;
}
