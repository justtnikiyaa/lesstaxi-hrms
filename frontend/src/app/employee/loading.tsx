export default function EmployeeLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading employee portal">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="bg-slate-900/90 px-6 py-8 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="h-5 w-44 rounded-full bg-slate-700" />
              <div className="h-8 w-64 max-w-full rounded-lg bg-slate-700" />
              <div className="h-4 w-48 rounded bg-slate-700/80" />
            </div>
            <div className="h-14 w-full rounded-2xl bg-slate-700 sm:w-56" />
          </div>
        </div>
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-5">
              <div className="h-3.5 w-24 rounded bg-slate-200" />
              <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-36 rounded bg-slate-200" />
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-11 w-full rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
