import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';
import { EmployeeAttendancePortal } from '@/components/employee/EmployeeAttendancePortal';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { getCurrentUser } from '@/lib/serverAuth';
import type { AttendanceDay, AttendanceHistoryData, TodayAttendanceData } from '@/types/attendance';

export const instant = false;

export default async function EmployeeDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword) redirect('/change-password');
  if (user.role !== 'employee') redirect('/admin/dashboard');

  const { year, month, monthKey, dateKey } = getCurrentPeriod();

  const [todayData, historyData] = await Promise.all([
    fetchBackendServer<TodayAttendanceData>('/attendance/today'),
    fetchBackendServer<AttendanceHistoryData>(`/attendance/history?month=${monthKey}&limit=31`),
  ]);

  const initialToday: AttendanceDay = todayData?.attendance ?? {
    id: null,
    date: dateKey,
    isCheckedIn: false,
    activeSession: null,
    sessions: [],
    totalMinutes: 0,
    totalHours: 0,
  };

  const initialHistory: AttendanceHistoryData = historyData ?? {
    records: [],
    summary: {
      totalDays: 0,
      totalMinutes: 0,
      totalHours: 0,
    },
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-widest text-amber-700 uppercase">
                LessTaxi HRMS
              </p>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Employee Attendance Portal
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="text-xs text-slate-500">{user.employeeId}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <EmployeeAttendancePortal
          user={user}
          initialToday={initialToday}
          initialHistory={initialHistory}
          initialYear={year}
          initialMonth={month}
        />
      </main>
    </div>
  );
}
