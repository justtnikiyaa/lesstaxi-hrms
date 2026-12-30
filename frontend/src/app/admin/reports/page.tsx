import Link from 'next/link';
import { FileBarChart2 } from 'lucide-react';

export default function AdminReportsPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review daily attendance sessions and monthly working hours by employee.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-2xs">
        <FileBarChart2 className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">Monthly Report Module</h2>
        <p className="mt-1 text-sm text-slate-500">
          The interactive monthly attendance report viewer will be connected in the next step.
        </p>
        <Link
          href="/admin/dashboard"
          className="mt-5 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to Employees
        </Link>
      </div>
    </div>
  );
}
