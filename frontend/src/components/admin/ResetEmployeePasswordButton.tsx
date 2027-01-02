'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2 } from 'lucide-react';
import { CredentialsModal } from '@/components/admin/CredentialsModal';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { Employee } from '@/types/employee';

interface ResetEmployeePasswordButtonProps {
  employee: Employee;
}

export function ResetEmployeePasswordButton({ employee }: ResetEmployeePasswordButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  async function handleConfirmReset() {
    setIsResetting(true);
    try {
      const res = await fetch(`/api/employees/${employee.id}/reset-password`, {
        method: 'POST',
      });
      const payload = (await res.json()) as
        | ApiSuccessResponse<{
            message: string;
            employee: Employee;
            temporaryPassword: string;
          }>
        | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, 'Failed to reset employee password.')
          : 'Failed to reset employee password.';
        toast.error(message);
        return;
      }

      setConfirmOpen(false);
      setTempPassword(payload.data.temporaryPassword);
      toast.success(`Generated a new temporary password for ${employee.employeeId}.`);
      router.refresh();
    } catch {
      toast.error('Network error while resetting password.');
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100"
      >
        <KeyRound className="h-4 w-4" />
        <span>Reset Password</span>
      </button>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Reset employee password?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Generate a new one-time temporary password for{' '}
              <span className="font-semibold text-slate-900">{employee.fullName}</span> (
              {employee.employeeId})? Their current password will stop working immediately.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isResetting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                disabled={isResetting}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {isResetting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                <span>Generate New Password</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tempPassword && (
        <CredentialsModal
          title="Temporary Password Reset"
          fullName={employee.fullName}
          employeeId={employee.employeeId}
          email={employee.email}
          temporaryPassword={tempPassword}
          onClose={() => setTempPassword(null)}
        />
      )}
    </>
  );
}
