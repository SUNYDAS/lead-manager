const TILES = [
  { key: 'pending', label: 'Pending' },
  { key: 'stale', label: 'Waiting 24h+', tone: 'warn' },
  { key: 'inProcess', label: 'In process' },
  { key: 'total', label: 'Total' },
]

export function LeadStatStrip({ stats, isLoading }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {TILES.map(({ key, label, tone }) => {
        const value = stats?.[key] ?? 0
        // The overdue tile only shouts when there is something to shout about.
        const alarming = tone === 'warn' && !isLoading && value > 0

        return (
          <div
            key={key}
            className={`rounded-xl border px-4 py-3 ${
              alarming ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'
            }`}
          >
            <p
              className={`text-xs font-medium uppercase tracking-wide ${
                alarming ? 'text-red-600' : 'text-slate-400'
              }`}
            >
              {label}
            </p>
            <p className={`mt-1 text-2xl font-semibold ${alarming ? 'text-red-700' : 'text-slate-900'}`}>
              {isLoading ? '—' : value}
            </p>
          </div>
        )
      })}
    </div>
  )
}
