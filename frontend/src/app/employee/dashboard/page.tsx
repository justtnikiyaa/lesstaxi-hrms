import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { EmployeeCheckInDashboard } from '@/components/employee/EmployeeCheckInDashboard';
import { fetchBackendServer } from '@/lib/backendProxy';
import { getCurrentPeriod } from '@/lib/dateFormat';
import { getCurrentUser } from '@/lib/serverAuth';
import type { AttendanceDay, TodayAttendanceData } from '@/types/attendance';

export const metadata: Metadata = {
  title: 'Attendance Dashboard | LessTaxi HRMS',
  description: 'Check in, check out, and view today’s work sessions.',
};

export const instant = false;

export default async function EmployeeDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { dateKey } = getCurrentPeriod();
  const todayData = await fetchBackendServer<TodayAttendanceData>('/attendance/today');

  const initialToday: AttendanceDay = todayData?.attendance ?? {
    id: null,
    date: dateKey,
    isCheckedIn: false,
    activeSession: null,
    sessions: [],
    totalMinutes: 0,
    totalHours: 0,
  };

  return <EmployeeCheckInDashboard user={user} initialToday={initialToday} />;
}
