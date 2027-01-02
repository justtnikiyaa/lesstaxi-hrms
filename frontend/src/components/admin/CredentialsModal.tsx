'use client';

import { useState } from 'react';
import { Check, CheckCircle2, Copy, KeyRound, Mail, X } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface CredentialsModalProps {
  title: string;
  fullName: string;
  employeeId: string;
  email: string;
  temporaryPassword: string;
  onClose: () => void;
}

export function CredentialsModal({
  title,
  fullName,
  employeeId,
  email,
  temporaryPassword,
  onClose,
}: CredentialsModalProps) {
  const toast = useToast();
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  async function copyText(value: string, field: 'email' | 'password') {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(
        field === 'password'
          ? 'Temporary password copied to clipboard.'
          : 'Email address copied to clipboard.',
      );
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2500);
    } catch {
      toast.error('Unable to copy automatically. Please select and copy manually.');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/20">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              <p className="mt-0.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">{fullName}</span>{' '}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                  {employeeId}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close credentials dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {/* Login Email */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <Mail className="h-3.5 w-3.5" />
                Login Email
              </span>
              <button
                type="button"
                onClick={() => void copyText(email, 'email')}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {copiedField === 'email' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 select-all">
              {email}
            </p>
          </div>

          {/* Temporary Password */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-amber-900 uppercase">
                <KeyRound className="h-3.5 w-3.5 text-amber-700" />
                Temporary Password
              </span>
              <button
                type="button"
                onClick={() => void copyText(temporaryPassword, 'password')}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                {copiedField === 'password' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Password</span>
                  </>
                )}
              </button>
            </div>
            <code className="mt-2 block rounded-lg border border-amber-200 bg-white px-3 py-2 text-center font-mono text-lg font-bold tracking-wider text-slate-900 select-all">
              {temporaryPassword}
            </code>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-600">
          Copy and share this temporary password securely. For security, it is only shown once, and
          the user will be required to set a new password on their next login.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
