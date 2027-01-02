'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Building,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { getApiErrorMessage } from '@/lib/apiError';
import type { ApiErrorResponse, ApiSuccessResponse, AuthUser } from '@/types/auth';

interface EmployeeProfileViewProps {
  initialUser: AuthUser;
}

export function EmployeeProfileView({ initialUser }: EmployeeProfileViewProps) {
  const router = useRouter();
  const toast = useToast();

  // Personal details form state
  const [user, setUser] = useState<AuthUser>(initialUser);
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [phone, setPhone] = useState(initialUser.phone);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const hasMinLength = newPassword.length >= 8;
  const hasLetter = /[A-Za-z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const initials = user.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const joinedDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const hasProfileChanges =
    fullName.trim() !== user.fullName || phone.trim() !== (user.phone ?? '');

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      const msg = 'Full name must be at least 2 characters.';
      setProfileError(msg);
      toast.error(msg);
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: trimmedName, phone: trimmedPhone }),
      });

      const payload = (await res.json()) as
        ApiSuccessResponse<{ message: string; user: AuthUser }> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const msg = !payload.success
          ? getApiErrorMessage(payload, 'Unable to update profile.')
          : 'Unable to update profile.';
        setProfileError(msg);
        toast.error(msg);
        return;
      }

      setUser(payload.data.user);
      setFullName(payload.data.user.fullName);
      setPhone(payload.data.user.phone);
      const msg = 'Your profile details have been updated.';
      setProfileSuccess(msg);
      toast.success(msg);
      router.refresh();
    } catch {
      const msg = 'Network error while updating your profile. Please try again.';
      setProfileError(msg);
      toast.error(msg);
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      const msg = 'Please fill in all password fields.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    if (!hasMinLength || !hasLetter || !hasNumber) {
      const msg = 'New password must be at least 8 characters and include a letter and a number.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    if (!passwordsMatch) {
      const msg = 'New password and confirmation do not match.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    if (currentPassword === newPassword) {
      const msg = 'New password must be different from your current password.';
      setPasswordError(msg);
      toast.error(msg);
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const payload = (await res.json()) as
        ApiSuccessResponse<{ message: string }> | ApiErrorResponse;

      if (!res.ok || !payload.success) {
        const msg = !payload.success
          ? getApiErrorMessage(payload, 'Unable to change password.')
          : 'Unable to change password.';
        setPasswordError(msg);
        toast.error(msg);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      const msg = 'Password changed successfully.';
      setPasswordSuccess(msg);
      toast.success(msg);
    } catch {
      const msg = 'Network error while changing password. Please try again.';
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsChangingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your display name, contact phone, and account password.
        </p>
      </div>

      {/* Account Overview Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-amber-400">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{user.fullName}</h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {user.employeeId}
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                  Active
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {user.designation} &middot; {user.department}
              </p>
            </div>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <BadgeCheck className="h-3.5 w-3.5 text-slate-400" />
              Employee ID
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {user.employeeId}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              Work Email
            </dt>
            <dd className="mt-1 truncate text-sm font-medium text-slate-900">{user.email}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <Building className="h-3.5 w-3.5 text-slate-400" />
              Department
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {user.department} <span className="text-xs text-slate-500">({user.designation})</span>
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Member Since
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">{joinedDate}</dd>
          </div>
        </dl>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Email, Employee ID, department, and designation are managed by HR administrators.
          </span>
        </p>
      </section>

      {/* Two-column forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Update Name & Phone Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900/5 text-slate-700">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Personal Details</h3>
              <p className="text-xs text-slate-500">Update your display name and phone number.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="mt-5 space-y-4">
            {profileError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="profile-fullName"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-fullName"
                  name="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSavingProfile || !hasProfileChanges}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-500">
                Keep your account secure with a strong password.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
            {passwordError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="profile-currentPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Current Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-currentPassword"
                  name="currentPassword"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-newPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-newPassword"
                  name="newPassword"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a new password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-confirmPassword"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Confirm New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-confirmPassword"
                  name="confirmPassword"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                />
              </div>
            </div>

            <ul className="space-y-1.5 rounded-lg bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              {[
                { ok: hasMinLength, label: 'At least 8 characters' },
                { ok: hasLetter, label: 'Contains at least one letter' },
                { ok: hasNumber, label: 'Contains at least one number' },
                { ok: passwordsMatch, label: 'Confirmation matches new password' },
              ].map((rule) => (
                <li key={rule.label} className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      rule.ok ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <span className={rule.ok ? 'font-medium text-emerald-700' : ''}>
                    {rule.label}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
