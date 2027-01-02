import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  Building,
  Calendar,
  FileBarChart2,
  KeyRound,
  Mail,
  Pencil,
  Phone,
} from 'lucide-react';
import { EmployeeStatusButton } from '@/components/admin/EmployeeStatusButton';
import { ResetEmployeePasswordButton } from '@/components/admin/ResetEmployeePasswordButton';
import { fetchBackendServer } from '@/lib/backendProxy';
import type { Employee } from '@/types/employee';

export const instant = false;

interface EmployeeProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function EmployeeProfilePage({ params }: EmployeeProfilePageProps) {
  const { id } = await params;
  const data = await fetchBackendServer<{ employee: Employee }>(
    `/employees/${encodeURIComponent(id)}`,
  );

  if (!data?.employee) {
    notFound();
  }

  const { employee } = data;
  const joinedDate = new Date(employee.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const initials = employee.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/admin/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Employees</span>
      </Link>

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-amber-400">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {employee.fullName}
                </h1>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {employee.employeeId}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {employee.designation} &middot; {employee.department}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
                    employee.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                  }`}
                >
                  {employee.isActive ? 'Active Account' : 'Deactivated'}
                </span>
                {employee.mustChangePassword && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-600/20">
                    <KeyRound className="h-3 w-3" />
                    Pending First Password Change
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href={`/admin/reports?employeeId=${employee.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <FileBarChart2 className="h-4 w-4" />
              <span>Attendance Report</span>
            </Link>
            <Link
              href={`/admin/employees/${employee.id}/edit`}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit</span>
            </Link>
            <ResetEmployeePasswordButton employee={employee} />
            <EmployeeStatusButton employee={employee} />
          </div>
        </div>

        {/* Details Grid */}
        <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <BadgeCheck className="h-4 w-4 text-slate-400" />
              Employee ID
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-semibold text-slate-900">
              {employee.employeeId}
            </dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Mail className="h-4 w-4 text-slate-400" />
              Email Address
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">{employee.email}</dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Phone className="h-4 w-4 text-slate-400" />
              Phone Number
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">
              {employee.phone || 'Not provided'}
            </dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Building className="h-4 w-4 text-slate-400" />
              Department
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">{employee.department}</dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Briefcase className="h-4 w-4 text-slate-400" />
              Designation
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">{employee.designation}</dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Banknote className="h-4 w-4 text-slate-400" />
              Hourly Rate
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">
              {employee.hourlyRate > 0
                ? `LKR ${employee.hourlyRate.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} / hr`
                : 'Not set'}
            </dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <Calendar className="h-4 w-4 text-slate-400" />
              Account Created
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-900">{joinedDate}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
