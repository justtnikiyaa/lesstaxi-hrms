'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Save,
  Search,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { CredentialsModal } from '@/components/admin/CredentialsModal';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { AdminAccount, AdminListData, CreateAdminData } from '@/types/admin';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/auth';

interface AdminAccountsManagerProps {
  initialAdmins: AdminAccount[];
}

type StatusFilter = 'all' | 'active' | 'inactive';

interface AdminFormState {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
}

const EMPTY_FORM: AdminFormState = {
  fullName: '',
  email: '',
  phone: '',
  department: 'Administration',
  designation: 'HR Administrator',
};

export function AdminAccountsManager({ initialAdmins }: AdminAccountsManagerProps) {
  const toast = useToast();
  const [admins, setAdmins] = useState<AdminAccount[]>(initialAdmins);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);
  const [formState, setFormState] = useState<AdminFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // One-time temporary password banner + modal
  const [createdResult, setCreatedResult] = useState<CreateAdminData | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<{
    title: string;
    admin: AdminAccount;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Activate / Deactivate dialog state
  const [statusTarget, setStatusTarget] = useState<AdminAccount | null>(null);
  const [isMutatingStatus, setIsMutatingStatus] = useState(false);

  // Reset Password dialog state
  const [resetTarget, setResetTarget] = useState<AdminAccount | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const fetchAdmins = useCallback(
    async (query: string, status: StatusFilter) => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('search', query.trim());
        if (status !== 'all') params.set('status', status);

        const url = `/api/admins${params.toString() ? `?${params.toString()}` : ''}`;
        const res = await fetch(url, { cache: 'no-store' });
        const payload = (await res.json()) as ApiSuccessResponse<AdminListData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to load admin accounts.')
            : 'Failed to load admin accounts.';
          setError(message);
          toast.error(message);
          return;
        }

        setAdmins(payload.data.admins);
      } catch {
        const message = 'Unable to fetch admin accounts. Please try again.';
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
      void fetchAdmins(search, statusFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, fetchAdmins]);

  function openCreateModal() {
    setModalMode('create');
    setEditingAdmin(null);
    setFormState(EMPTY_FORM);
    setFormError(null);
  }

  function openEditModal(admin: AdminAccount) {
    setModalMode('edit');
    setEditingAdmin(admin);
    setFormState({
      fullName: admin.fullName,
      email: admin.email,
      phone: admin.phone,
      department: admin.department || 'Administration',
      designation: admin.designation || 'HR Administrator',
    });
    setFormError(null);
  }

  function closeModal() {
    if (isSaving) return;
    setModalMode(null);
    setEditingAdmin(null);
    setFormError(null);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!formState.fullName.trim() || !formState.email.trim()) {
      setFormError('Full name and email address are required.');
      return;
    }

    setIsSaving(true);
    try {
      const body = {
        fullName: formState.fullName.trim(),
        email: formState.email.trim(),
        phone: formState.phone.trim(),
        department: formState.department.trim() || 'Administration',
        designation: formState.designation.trim() || 'HR Administrator',
      };

      if (modalMode === 'create') {
        const res = await fetch('/api/admins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<CreateAdminData> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to create admin account.')
            : 'Failed to create admin account.';
          setFormError(message);
          toast.error(message);
          return;
        }

        setCreatedResult(payload.data);
        setCredentialsModal({
          title: 'Admin Account Created',
          admin: payload.data.admin,
          temporaryPassword: payload.data.temporaryPassword,
        });
        setCopied(false);
        setModalMode(null);
        toast.success(`Created admin account ${payload.data.admin.employeeId}.`);
        await fetchAdmins(search, statusFilter);
      } else if (modalMode === 'edit' && editingAdmin) {
        const res = await fetch(`/api/admins/${editingAdmin.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = (await res.json()) as
          ApiSuccessResponse<{ admin: AdminAccount }> | ApiErrorResponse;

        if (!res.ok || !payload.success) {
          const message = !payload.success
            ? getApiErrorMessage(payload, 'Failed to update admin account.')
            : 'Failed to update admin account.';
          setFormError(message);
          toast.error(message);
          return;
        }

        setModalMode(null);
        setEditingAdmin(null);
        toast.success('Admin account updated.');
        await fetchAdmins(search, statusFilter);
      }
    } catch {
      const message = 'Network error. Please try again.';
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget) return;
    setIsMutatingStatus(true);
    setError(null);

    const action = statusTarget.isActive ? 'deactivate' : 'activate';
    try {
      const res = await fetch(`/api/admins/${statusTarget.id}/${action}`, {
        method: 'PATCH',
      });
      const payload = (await res.json()) as
        ApiSuccessResponse<{ message: string; admin: AdminAccount }> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, `Failed to ${action} admin account.`)
          : `Failed to ${action} admin account.`;
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(
        `${statusTarget.fullName} (${statusTarget.employeeId}) has been ${
          action === 'deactivate' ? 'deactivated' : 'reactivated'
        }.`,
      );
      setStatusTarget(null);
      await fetchAdmins(search, statusFilter);
    } catch {
      const message = 'Network error while updating admin status.';
      setError(message);
      toast.error(message);
    } finally {
      setIsMutatingStatus(false);
    }
  }

  async function handleConfirmResetPassword() {
    if (!resetTarget) return;
    setIsResettingPassword(true);
    setError(null);

    try {
      const res = await fetch(`/api/admins/${resetTarget.id}/reset-password`, {
        method: 'POST',
      });
      const payload = (await res.json()) as
        | ApiSuccessResponse<{
            message: string;
            admin: AdminAccount;
            temporaryPassword: string;
          }>
        | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const message = !payload.success
          ? getApiErrorMessage(payload, 'Failed to reset admin password.')
          : 'Failed to reset admin password.';
        setError(message);
        toast.error(message);
        return;
      }

      setCreatedResult({
        admin: payload.data.admin,
        temporaryPassword: payload.data.temporaryPassword,
      });
      setCredentialsModal({
        title: 'Temporary Password Reset',
        admin: payload.data.admin,
        temporaryPassword: payload.data.temporaryPassword,
      });
      setCopied(false);
      setResetTarget(null);
      toast.success(`Generated a new temporary password for ${payload.data.admin.employeeId}.`);
      await fetchAdmins(search, statusFilter);
    } catch {
      const message = 'Network error while resetting admin password.';
      setError(message);
      toast.error(message);
    } finally {
      setIsResettingPassword(false);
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

  const totalCount = admins.length;
  const activeCount = admins.filter((a) => a.isActive).length;
  const inactiveCount = totalCount - activeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Super Admin Only</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Admin Accounts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create and manage HR administrator accounts with access to employee management and
            attendance reports.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add Admin</span>
        </button>
      </div>

      {/* One-time temporary password banner */}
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
                    Admin account created successfully
                  </h2>
                  <p className="mt-0.5 text-sm text-emerald-800">
                    <span className="font-semibold">{createdResult.admin.fullName}</span> (
                    {createdResult.admin.employeeId}) &middot; {createdResult.admin.email}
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
                  Share this temporary password securely with the administrator. It is displayed
                  only once, and they must set a new password on first login.
                </p>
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

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-slate-500 uppercase">
              Total Admins
            </span>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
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
            <ShieldOff className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-700">{inactiveCount}</p>
        </div>
      </div>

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
            placeholder="Search by admin name or email..."
            aria-label="Search by admin name or email"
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

      {/* Admins table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading admin accounts...</span>
          </div>
        ) : admins.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No admin accounts found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {search.trim()
                ? `No admins matched "${search.trim()}".`
                : 'Create an HR administrator account to delegate employee management.'}
            </p>
            {!search.trim() && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <UserPlus className="h-4 w-4" />
                Add Admin
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {admins.map((admin) => (
                <div key={admin.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate font-semibold text-slate-900">{admin.fullName}</p>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                          {admin.employeeId}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500">{admin.email}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
                        admin.isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                      }`}
                    >
                      {admin.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>{admin.designation || 'HR Administrator'}</span>
                    <span className="text-slate-300">&middot;</span>
                    <span>{admin.department || 'Administration'}</span>
                    {admin.mustChangePassword && admin.isActive && (
                      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                        Temp Password
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(admin)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetTarget(admin)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-200 px-2.5 py-2 text-xs font-medium text-amber-800 transition hover:bg-amber-50"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Reset PW</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusTarget(admin)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                        admin.isActive
                          ? 'border-red-200 text-red-700 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {admin.isActive ? (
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
                    <th className="px-5 py-3.5">Administrator</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admins.map((admin) => (
                    <tr key={admin.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-amber-400">
                            {admin.fullName
                              .split(' ')
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-slate-900">
                                {admin.fullName}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                                {admin.employeeId}
                              </span>
                            </div>
                            <p className="truncate text-xs text-slate-500">{admin.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        <p>{admin.department || 'Administration'}</p>
                        <p className="text-xs text-slate-500">
                          {admin.designation || 'HR Administrator'}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">{admin.phone || '-'}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
                              admin.isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                            }`}
                          >
                            {admin.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {admin.mustChangePassword && admin.isActive && (
                            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                              Temp Password
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(admin)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setResetTarget(admin)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-50"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>Reset Password</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatusTarget(admin)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                              admin.isActive
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {admin.isActive ? (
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

      {/* Create / Edit Admin Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {modalMode === 'create' ? 'Create Admin Account' : 'Edit Admin Account'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {modalMode === 'create'
                    ? 'A one-time temporary password will be generated for first-time login.'
                    : `Updating ${editingAdmin?.fullName} (${editingAdmin?.employeeId})`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} noValidate className="mt-5 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-fullName"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="admin-fullName"
                  type="text"
                  required
                  value={formState.fullName}
                  onChange={(e) => setFormState((s) => ({ ...s, fullName: e.target.value }))}
                  placeholder="e.g. Dilshan Jayawardena"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    placeholder="hr.admin@lesstaxi.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-phone"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Phone Number
                  </label>
                  <input
                    id="admin-phone"
                    type="tel"
                    value={formState.phone}
                    onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                    placeholder="+94 77 123 4567"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-department"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Department
                  </label>
                  <input
                    id="admin-department"
                    type="text"
                    value={formState.department}
                    onChange={(e) => setFormState((s) => ({ ...s, department: e.target.value }))}
                    placeholder="Administration"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-designation"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Designation
                  </label>
                  <input
                    id="admin-designation"
                    type="text"
                    value={formState.designation}
                    onChange={(e) => setFormState((s) => ({ ...s, designation: e.target.value }))}
                    placeholder="HR Administrator"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : modalMode === 'create' ? (
                    <UserPlus className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>
                    {isSaving
                      ? modalMode === 'create'
                        ? 'Creating...'
                        : 'Saving...'
                      : modalMode === 'create'
                        ? 'Create Admin'
                        : 'Save Changes'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate / Reactivate Confirmation Dialog */}
      {statusTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {statusTarget.isActive ? 'Deactivate admin account?' : 'Reactivate admin account?'}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {statusTarget.isActive ? (
                <>
                  <span className="font-semibold text-slate-900">{statusTarget.fullName}</span> (
                  {statusTarget.employeeId}) will immediately lose access to the Admin Portal.
                </>
              ) : (
                <>
                  Restore Admin Portal access for{' '}
                  <span className="font-semibold text-slate-900">{statusTarget.fullName}</span> (
                  {statusTarget.employeeId})?
                </>
              )}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setStatusTarget(null)}
                disabled={isMutatingStatus}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusChange}
                disabled={isMutatingStatus}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
                  statusTarget.isActive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isMutatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{statusTarget.isActive ? 'Deactivate' : 'Reactivate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Reset Password Confirmation Dialog */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Reset admin password?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Generate a new one-time temporary password for{' '}
              <span className="font-semibold text-slate-900">{resetTarget.fullName}</span> (
              {resetTarget.employeeId})? Their current password will stop working immediately, and
              they will be prompted to set a new password on next login.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                disabled={isResettingPassword}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResetPassword()}
                disabled={isResettingPassword}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {isResettingPassword ? (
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

      {/* Prominent Temporary Password Modal */}
      {credentialsModal && (
        <CredentialsModal
          title={credentialsModal.title}
          fullName={credentialsModal.admin.fullName}
          employeeId={credentialsModal.admin.employeeId}
          email={credentialsModal.admin.email}
          temporaryPassword={credentialsModal.temporaryPassword}
          onClose={() => setCredentialsModal(null)}
        />
      )}
    </div>
  );
}
