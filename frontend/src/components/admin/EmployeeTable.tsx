'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee, EmployeeListData } from '@/types/employee';

interface EmployeeTableProps {
  initialEmployees: Employee[];
}

type StatusFilter = 'all' | 'active' | 'inactive';

export function EmployeeTable({ initialEmployees }: EmployeeTableProps) {
  const toast = useToast();
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<Employee | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const fetchEmployees = useCallback(
    async (query: string, status: StatusFilter) => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('search', query.trim());
        if (status !== 'all') params.set('status', status);

        const url = `/api/employees${params.toString() ? `?${params.toString()}` : ''}`;
        const res = await fetch(url, { cache: 'no-store' });
        const payload = (await res.json()) as
          ApiSuccessResponse<EmployeeListData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to load employees.')
            : 'Failed to load employees.';
          setError(message);
          toast.error(message);
          return;
        }

        setEmployees(payload.data.employees);
      } catch {
        const message = 'Unable to fetch employees. Please try again.';
        setError(message);
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEmployees(search, statusFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, fetchEmployees]);

  async function handleConfirmStatusChange() {
    if (!actionTarget) return;
    setIsMutating(true);
    setError(null);
    setFeedback(null);

    const action = actionTarget.isActive ? 'deactivate' : 'activate';
    try {
      const res = await fetch(`/api/employees/${actionTarget.id}/${action}`, {
        method: 'PATCH',
      });
      const payload = (await res.json()) as
        ApiSuccessResponse<{ message: string; employee: Employee }> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, `Failed to ${action} employee.`)
          : `Failed to ${action} employee.`;
        setError(message);
        toast.error(message);
        return;
      }

      const successMessage = `${actionTarget.fullName} (${actionTarget.employeeId}) has been ${
        action === 'deactivate' ? 'deactivated' : 'reactivated'
      }.`;
      setFeedback(successMessage);
      toast.success(successMessage);
      setActionTarget(null);
      await fetchEmployees(search, statusFilter);
    } catch {
      const message = 'Network error while updating employee status.';
      setError(message);
      toast.error(message);
    } finally {
      setIsMutating(false);
    }
  }

  const totalCount = employees.length;
  const activeCount = employees.filter((e) => e.isActive).length;
  const inactiveCount = totalCount - activeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employees</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage employee accounts, profiles, and access status.
          </p>
        </div>
        <Link
          href="/admin/employees/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add Employee</span>
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-slate-500 uppercase">
              Showing
            </span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-emerald-700 uppercase">
              Active
            </span>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-slate-500 uppercase">
              Deactivated
            </span>
            <UserMinus className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-700">{inactiveCount}</p>
        </div>
      </div>

      {/* Alerts */}
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="text-emerald-600 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search + filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee name..."
            aria-label="Search by employee name"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 sm:flex sm:items-center">
          {(['all', 'active', 'inactive'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-center text-xs font-medium capitalize transition ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Employee table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading employees...</span>
          </div>
        ) : employees.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No employees found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {search.trim()
                ? `No employees matched "${search.trim()}".`
                : 'Get started by adding your first employee account.'}
            </p>
            {!search.trim() && (
              <Link
                href="/admin/employees/new"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <UserPlus className="h-4 w-4" />
                Add Employee
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Mobile card list */}
            <div className="divide-y divide-slate-100 md:hidden">
              {employees.map((emp) => (
                <div key={emp.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900/5 text-xs font-bold text-slate-700">
                        {emp.fullName
                          .split(' ')
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/employees/${emp.id}`}
                            className="truncate font-semibold text-slate-900 hover:underline"
                          >
                            {emp.fullName}
                          </Link>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            {emp.employeeId}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-500">{emp.email}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        emp.isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                      }`}
                    >
                      {emp.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>{emp.designation || '—'}</span>
                    <span className="text-slate-300">&middot;</span>
                    <span>{emp.department || '—'}</span>
                    {emp.mustChangePassword && emp.isActive && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                        Temp Password
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <Link
                      href={`/admin/employees/${emp.id}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Link>
                    <Link
                      href={`/admin/employees/${emp.id}/edit`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActionTarget(emp)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                        emp.isActive
                          ? 'border-red-200 text-red-700 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {emp.isActive ? (
                        <>
                          <UserMinus className="h-3.5 w-3.5" />
                          <span>Disable</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Enable</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Designation</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900/5 text-xs font-bold text-slate-700">
                            {emp.fullName
                              .split(' ')
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/admin/employees/${emp.id}`}
                                className="truncate font-semibold text-slate-900 hover:underline"
                              >
                                {emp.fullName}
                              </Link>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                                {emp.employeeId}
                              </span>
                            </div>
                            <p className="truncate text-xs text-slate-500">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-700">{emp.department || '—'}</td>
                      <td className="px-5 py-4 text-slate-700">{emp.designation || '—'}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              emp.isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                            }`}
                          >
                            {emp.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {emp.mustChangePassword && emp.isActive && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                              Temp Password
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/employees/${emp.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Link>
                          <Link
                            href={`/admin/employees/${emp.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setActionTarget(emp)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                              emp.isActive
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {emp.isActive ? (
                              <>
                                <UserMinus className="h-3.5 w-3.5" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Confirmation dialog */}
      {actionTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {actionTarget.isActive ? 'Deactivate employee?' : 'Reactivate employee?'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {actionTarget.isActive ? (
                <>
                  <span className="font-semibold text-slate-900">{actionTarget.fullName}</span> (
                  {actionTarget.employeeId}) will immediately lose access to sign in and record
                  attendance. Their historical records will be preserved.
                </>
              ) : (
                <>
                  Restore portal access for{' '}
                  <span className="font-semibold text-slate-900">{actionTarget.fullName}</span> (
                  {actionTarget.employeeId})?
                </>
              )}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                disabled={isMutating}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                disabled={isMutating}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                  actionTarget.isActive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isMutating && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{actionTarget.isActive ? 'Deactivate' : 'Reactivate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
