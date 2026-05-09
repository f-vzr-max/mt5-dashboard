export default function Loading() {
  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading dashboard…</span>

      {/* Header bar */}
      <div className="h-8 w-48 bg-slate-800/60 rounded animate-pulse" />

      {/* 4 KPI / card skeletons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2"
          >
            <div className="h-3 w-20 bg-slate-800/60 rounded animate-pulse" />
            <div className="h-6 w-28 bg-slate-800/60 rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Table skeleton */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4 space-y-3">
        <div className="h-4 w-32 bg-slate-800/60 rounded animate-pulse" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-9 w-full bg-slate-800/40 rounded animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
