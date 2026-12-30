import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EmployeeForm } from '@/components/admin/EmployeeForm';

export default function NewEmployeePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Employees</span>
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Add New Employee</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create an employee account. An Employee ID and one-time temporary password will be
          generated automatically.
        </p>
      </div>

      <EmployeeForm mode="create" />
    </div>
  );
}
