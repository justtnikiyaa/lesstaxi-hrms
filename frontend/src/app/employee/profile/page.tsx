import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { EmployeeProfileView } from '@/components/employee/EmployeeProfileView';
import { getCurrentUser } from '@/lib/serverAuth';

export const metadata: Metadata = {
  title: 'My Profile | LessTaxi HRMS',
  description: 'View your employee details and change your account password.',
};

export const instant = false;

export default async function EmployeeProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return <EmployeeProfileView initialUser={user} />;
}
