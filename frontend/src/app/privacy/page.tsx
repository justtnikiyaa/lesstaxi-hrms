import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Building2, Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | LessTaxi HRMS',
  description:
    'How LessTaxi HRMS collects, stores, and protects employee attendance and account data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-widest text-amber-700 uppercase">
                LessTaxi
              </p>
              <p className="text-sm font-bold text-slate-900">HRMS Portal</p>
            </div>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Portal</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-700 uppercase">
            <Shield className="h-4 w-4" />
            <span>Legal &amp; Data Protection</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-slate-500">Effective Date: January 1, 2027</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Scope</h2>
              <p>
                This Privacy Policy describes how the LessTaxi Mini HR &amp; Attendance Management
                System (&ldquo;LessTaxi HRMS&rdquo;) collects, uses, stores, and protects personal
                information for LessTaxi employees and authorized HR administrators.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Information We Collect</h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Employee Profile Data:</strong> Employee ID, full name, work email
                  address, phone number, department, designation, account status, and role.
                </li>
                <li>
                  <strong>Attendance Records:</strong> Server-generated check-in and check-out
                  timestamps, daily session counts, regular working hours, and overtime hours
                  bucketed in the configured company timezone (Asia/Colombo). GPS or device location
                  data is not collected.
                </li>
                <li>
                  <strong>Authentication Credentials:</strong> Passwords are stored exclusively as
                  salted cryptographic hashes (bcrypt) and are never stored or displayed in plain
                  text after initial onboarding.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. How Information Is Used</h2>
              <p>
                Collected data is used strictly for internal human resources administration,
                workforce attendance tracking, monthly working-hour and overtime reporting, and
                account security enforcement. LessTaxi does not sell or share employee attendance
                records with third-party advertisers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                4. Access Controls &amp; Security
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Authentication tokens are stored in httpOnly cookies and verified on the server
                  for every protected API call.
                </li>
                <li>
                  Employees can view and record only their own attendance and cannot access other
                  employees&apos; records.
                </li>
                <li>
                  Authorized administrators can manage employee accounts and generate attendance
                  reports required for HR operations.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">5. Data Retention</h2>
              <p>
                When an employee account is deactivated by an administrator, portal access is
                revoked immediately while historical attendance records are retained for payroll,
                audit, and statutory compliance purposes.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">6. Contact</h2>
              <p>
                For corrections to your employee profile or questions about how your records are
                handled, please contact your LessTaxi HR Administrator at{' '}
                <span className="font-medium text-slate-900">admin@lesstaxi.com</span>.
              </p>
            </section>
          </div>

          <div className="mt-10 flex items-center justify-between border-t border-slate-100 pt-6 text-xs text-slate-500">
            <span>&copy; 2027 LessTaxi HRMS</span>
            <Link href="/terms" className="font-medium text-slate-700 hover:underline">
              Read Terms &amp; Conditions
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
