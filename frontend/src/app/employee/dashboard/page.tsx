import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';
import { getCurrentUser } from '@/lib/serverAuth';

export const instant = false;

export default async function EmployeeDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/change-password');
  if (user.role !== 'employee') redirect('/admin/dashboard');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
                LessTaxi HRMS
              </p>
              <h1 className="text-base font-semibold text-slate-900">Employee Attendance</h1>
            </div>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Welcome, {user.fullName}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {user.designation} &middot; {user.department} ({user.employeeId})
          </p>
          <p className="mt-4 text-sm text-slate-500">
            Daily check-in/check-out controls and attendance history will appear here.
          </p>
        </div>
      </main>
    </div>
  );
}
