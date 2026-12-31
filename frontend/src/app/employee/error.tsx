'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function EmployeeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Unable to load attendance view</h2>
        <p className="mt-2 text-sm text-slate-600">
          {error.message || 'An unexpected error occurred while loading your attendance data.'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Try again</span>
        </button>
      </div>
    </div>
  );
}
