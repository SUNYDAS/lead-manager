import { Link } from 'react-router-dom'
import { Copy } from 'lucide-react'
import { useDuplicates } from '../../hooks/useLeads'
import { StatusBadge } from './StatusBadge'
import { displayPhone, formatExactDateTime, relativeTime } from '../../lib/format'
import { pluralize } from '../../lib/format'

// Shown only when there is something to show. Nothing is merged or deleted
// here — the point is to stop someone chasing the same person twice, which
// only needs them to know the other submissions exist.
export function DuplicatePanel({ lead }) {
  const { data: duplicates } = useDuplicates(lead._id)

  if (!duplicates || duplicates.length === 0) return null

  const matchedOn = [
    duplicates.some((d) => d.email && d.email === lead.email) && 'email',
    duplicates.some((d) => d.phoneE164 && d.phoneE164 === lead.phoneE164) && 'phone',
  ].filter(Boolean)

  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <Copy className="h-4 w-4 text-amber-700" />
        <h3 className="text-sm font-semibold text-amber-900">
          {pluralize(duplicates.length, 'other submission')} from this person
        </h3>
      </div>

      <p className="mb-3 text-sm text-amber-800">
        Matched on {matchedOn.join(' and ')} within this client. Check these before calling, so nobody gets
        chased twice.
      </p>

      <div className="divide-y divide-amber-200 overflow-hidden rounded-lg border border-amber-200 bg-white">
        {duplicates.map((dupe) => (
          <Link
            key={dupe._id}
            to={`/leads/${dupe._id}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm hover:bg-amber-50"
          >
            <span className="font-medium text-slate-900">{dupe.fullName || 'Unnamed lead'}</span>
            <StatusBadge status={dupe.status} lead={dupe} />
            <span className="text-slate-500">{dupe.email || displayPhone(dupe) || '—'}</span>
            <span className="ml-auto text-xs text-slate-400" title={formatExactDateTime(dupe.createdAt)}>
              {new Date(dupe.createdAt) < new Date(lead.createdAt) ? 'earlier' : 'later'} ·{' '}
              {relativeTime(dupe.createdAt)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
