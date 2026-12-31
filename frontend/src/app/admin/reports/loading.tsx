export default function AdminReportsLoading() {
  return (
    <div
      className="animate-pulse space-y-6"
      aria-busy="true"
      aria-label="Loading attendance reports"
    >
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-lg bg-slate-200" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-200/80" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-10 rounded-lg bg-slate-200 lg:col-span-5" />
          <div className="h-10 rounded-lg bg-slate-200 lg:col-span-4" />
          <div className="h-10 rounded-lg bg-slate-200 lg:col-span-3" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="h-3.5 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-20 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-200/70" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center justify-between gap-4">
              <div className="h-4 w-32 rounded bg-slate-200" />
              <div className="h-7 w-56 rounded-lg bg-slate-200/80" />
              <div className="h-4 w-16 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
