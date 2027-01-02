import type { ReactNode } from 'react';
import { Building2 } from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold tracking-widest text-amber-700 uppercase">
            LessTaxi HRMS
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          {children}
        </div>

        <LegalFooter compact />
      </div>
    </main>
  );
}
