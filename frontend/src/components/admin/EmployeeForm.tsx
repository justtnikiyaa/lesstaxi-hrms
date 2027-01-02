'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  MailCheck,
  Save,
  UserPlus,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';
import type { CreateEmployeeData, Employee } from '@/types/employee';

interface EmployeeFormProps {
  mode: 'create' | 'edit';
  initialEmployee?: Employee;
}

export function EmployeeForm({ mode, initialEmployee }: EmployeeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [fullName, setFullName] = useState(initialEmployee?.fullName ?? '');
  const [email, setEmail] = useState(initialEmployee?.email ?? '');
  const [phone, setPhone] = useState(initialEmployee?.phone ?? '');
  const [department, setDepartment] = useState(initialEmployee?.department ?? '');
  const [designation, setDesignation] = useState(initialEmployee?.designation ?? '');
  const [hourlyRate, setHourlyRate] = useState(
    initialEmployee && initialEmployee.hourlyRate > 0 ? String(initialEmployee.hourlyRate) : '',
  );

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<CreateEmployeeData | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !department.trim() || !designation.trim()) {
      setError('Full name, email, department, and designation are required.');
      return;
    }

    const parsedRate = hourlyRate.trim() === '' ? 0 : Number(hourlyRate);
    if (!Number.isFinite(parsedRate) || parsedRate < 0 || parsedRate > 1_000_000) {
      setError('Hourly rate must be a valid number between 0 and 1,000,000.');
      return;
    }

    setIsSubmitting(true);
    try {
      const body = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department: department.trim(),
        designation: designation.trim(),
        hourlyRate: Math.round(parsedRate * 100) / 100,
      };

      if (mode === 'create') {
        const res = await fetch('/api/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<CreateEmployeeData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to create employee.')
            : 'Failed to create employee.';
          setError(message);
          toast.error(message);
          return;
        }

        setCreatedResult(payload.data);
        setCopied(false);
        setFullName('');
        setEmail('');
        setPhone('');
        setDepartment('');
        setDesignation('');
        setHourlyRate('');
        toast.success(`Created employee ${payload.data.employee.employeeId}.`);
        router.refresh();
      } else if (initialEmployee) {
        const res = await fetch(`/api/employees/${initialEmployee.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<{ employee: Employee }> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to update employee.')
            : 'Failed to update employee.';
          setError(message);
          toast.error(message);
          return;
        }

        toast.success('Employee profile updated.');
        router.push(`/admin/employees/${initialEmployee.id}`);
        router.refresh();
      }
    } catch {
      const message = 'Network error. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyPassword() {
    if (!createdResult) return;
    try {
      await navigator.clipboard.writeText(createdResult.temporaryPassword);
      setCopied(true);
      toast.success('Temporary password copied to clipboard.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Unable to copy password. Please select and copy it manually.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Dismissible temporary password banner (shown once after creation) */}
      {createdResult && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="space-y-2">
                <div>
                  <h2 className="text-sm font-bold text-emerald-950">
                    Employee account created successfully
                  </h2>
                  <p className="mt-0.5 text-sm text-emerald-800">
                    <span className="font-semibold">{createdResult.employee.fullName}</span> (
                    {createdResult.employee.employeeId}) &middot; {createdResult.employee.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5">
                  <KeyRound className="h-4 w-4 text-amber-600" />
                  <div className="text-xs text-slate-500">Temporary Password:</div>
                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm font-bold text-slate-900 select-all">
                    {createdResult.temporaryPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    {copied ? (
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

                <p className="text-xs text-emerald-800">
                  Share this temporary password securely with the employee. It is shown only once,
                  and they will be required to change it on first login.
                </p>

                {createdResult.emailDelivery && (
                  <div
                    className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                      createdResult.emailDelivery.sent
                        ? 'border-emerald-200 bg-white text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {createdResult.emailDelivery.sent ? (
                      <MailCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    )}
                    <span>{createdResult.emailDelivery.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={`/admin/employees/${createdResult.employee.id}`}
                    className="text-xs font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-700"
                  >
                    View employee profile
                  </Link>
                  <Link
                    href="/admin/dashboard"
                    className="text-xs font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-700"
                  >
                    Back to employee list
                  </Link>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCreatedResult(null)}
              aria-label="Dismiss banner"
              className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
      >
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-slate-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Kasun Perera"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kasun@lesstaxi.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+94 77 123 4567"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="department" className="mb-1.5 block text-sm font-medium text-slate-700">
              Department <span className="text-red-500">*</span>
            </label>
            <input
              id="department"
              name="department"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Engineering"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="designation"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Designation <span className="text-red-500">*</span>
            </label>
            <input
              id="designation"
              name="designation"
              type="text"
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Software Engineer"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="hourlyRate" className="mb-1.5 block text-sm font-medium text-slate-700">
              Hourly Rate (LKR / hr)
            </label>
            <input
              id="hourlyRate"
              name="hourlyRate"
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="e.g. 1500.00"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none sm:max-w-xs"
            />
            <p className="mt-1 text-xs text-slate-500">
              Optional. Used for basic regular and overtime salary estimates in monthly reports.
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <Link
            href={
              mode === 'edit' && initialEmployee
                ? `/admin/employees/${initialEmployee.id}`
                : '/admin/dashboard'
            }
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{mode === 'create' ? 'Creating...' : 'Saving...'}</span>
              </>
            ) : mode === 'create' ? (
              <>
                <UserPlus className="h-4 w-4" />
                <span>Create Employee</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
