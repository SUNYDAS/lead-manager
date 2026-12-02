export function StatTile({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-slate-900',
    good: 'text-emerald-700',
    bad: 'text-red-600',
    muted: 'text-slate-400',
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${tones[tone]}`}>{value}</p>
    </div>
  )
}
