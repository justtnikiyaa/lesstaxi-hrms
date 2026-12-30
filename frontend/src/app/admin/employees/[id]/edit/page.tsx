import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { EmployeeForm } from '@/components/admin/EmployeeForm';
import { fetchBackendServer } from '@/lib/backendProxy';
import type { Employee } from '@/types/employee';

export const instant = false;

interface EditEmployeePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEmployeePage({ params }: EditEmployeePageProps) {
  const { id } = await params;
  const data = await fetchBackendServer<{ employee: Employee }>(
    `/employees/${encodeURIComponent(id)}`,
  );

  if (!data?.employee) {
    notFound();
  }

  const { employee } = data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/admin/employees/${employee.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Profile</span>
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit Employee</h1>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
            {employee.employeeId}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Update profile details for {employee.fullName}.
        </p>
      </div>

      <EmployeeForm mode="edit" initialEmployee={employee} />
    </div>
  );
}
