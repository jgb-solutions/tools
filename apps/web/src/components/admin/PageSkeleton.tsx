/**
 * Loading placeholder for admin pages. Its own module on purpose: routes use it as their
 * pendingComponent, which ships with the main bundle, so it must not import charts or the UI kit.
 */
export function PageSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="mb-6 flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-white/10" />
        <div className="space-y-2">
          <div className="h-6 w-48 rounded bg-white/10" />
          <div className="h-4 w-72 rounded bg-white/5" />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-white/5 bg-white/5" />
        ))}
      </div>
      <div className="h-72 rounded-2xl border border-white/5 bg-white/5" />
    </div>
  )
}
