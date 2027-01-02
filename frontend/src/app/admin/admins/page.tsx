import { redirect } from 'next/navigation';
import { AdminAccountsManager } from '@/components/admin/AdminAccountsManager';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentUser } from '@/lib/serverAuth';
import type { AdminListData } from '@/types/admin';

export const instant = false;

export default async function SuperAdminAdminsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'super_admin') redirect('/admin/dashboard');

  const data = await fetchBackendServer<AdminListData>('/admins');
  const initialAdmins = data?.admins ?? [];

  return <AdminAccountsManager initialAdmins={initialAdmins} />;
}
