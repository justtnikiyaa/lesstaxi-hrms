'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, UserCheck, UserMinus } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee } from '@/types/employee';

interface EmployeeStatusButtonProps {
  employee: Employee;
}

export function EmployeeStatusButton({ employee }: EmployeeStatusButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const action = employee.isActive ? 'deactivate' : 'activate';

  async function handleConfirm() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/employees/${employee.id}/${action}`, { method: 'PATCH' });
      const payload = (await res.json()) as
        ApiSuccessResponse<{ employee: Employee }> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, `Unable to ${action} employee.`)
          : `Unable to ${action} employee.`;
        setError(message);
        toast.error(message);
        return;
      }

      setConfirmOpen(false);
      toast.success(
        `${employee.fullName} has been ${action === 'deactivate' ? 'deactivated' : 'reactivated'}.`,
      );
      router.refresh();
    } catch {
      const message = 'Network error. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
          employee.isActive
            ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
            : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
        }`}
      >
        {employee.isActive ? (
          <>
            <UserMinus className="h-4 w-4" />
            <span>Deactivate</span>
          </>
        ) : (
          <>
            <UserCheck className="h-4 w-4" />
            <span>Reactivate</span>
          </>
        )}
      </button>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {employee.isActive ? 'Deactivate employee?' : 'Reactivate employee?'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {employee.isActive
                ? `${employee.fullName} will no longer be able to sign in or check in. Their attendance history remains preserved.`
                : `Restore portal access for ${employee.fullName}?`}
            </p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isLoading}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isLoading}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                  employee.isActive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{employee.isActive ? 'Deactivate' : 'Reactivate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
