import { useClientAudit } from '../../../hooks/useClients'
import { formatExactDateTime, relativeTime } from '../../../lib/format'

const LABELS = {
  'client.view_as.start': 'Viewed the client portal',
  'client.view_as.end': 'Left the client portal',
  'client.api_key.reveal': 'Unlocked the API key',
  'client.api_key.regenerate': 'Regenerated the API key',
  'client.status.change': 'Changed the status',
  'client.user.password_reset': 'Reset a login password',
  'client.delete': 'Deleted the client',
}

function detailFor(entry) {
  if (entry.action === 'client.status.change') {
    return `${entry.metadata?.from} → ${entry.metadata?.to}`
  }
  if (entry.action === 'client.user.password_reset') {
    return `${entry.metadata?.email}${entry.metadata?.generated ? ' (generated)' : ''}`
  }
  if (entry.action === 'client.view_as.start') {
    const as = entry.targetUserId?.email || entry.metadata?.targetEmail
    return entry.endedAt ? `as ${as} · session ended` : `as ${as} · not closed`
  }
  return null
}

// Who did what to this client. Distinct from the lead activity feed above it:
// that is the client's own work, this is the agency acting on their account.
export function AuditFeed({ clientId }) {
  const { data: entries, isLoading } = useClientAudit(clientId)

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Admin actions</h3>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {isLoading && <p className="px-4 py-6 text-center text-sm text-slate-400">Loading…</p>}
        {!isLoading && entries?.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-400">
            Nothing recorded yet. Unlocking a key, changing the status or viewing the client portal all land here.
          </p>
        )}

        {entries?.map((entry) => {
          const detail = detailFor(entry)
          return (
            <div key={entry._id} className="px-4 py-3">
              <p className="text-sm text-slate-700">
                {LABELS[entry.action] || entry.action}
                {detail && <span className="text-slate-400"> · {detail}</span>}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {entry.actorUserId?.fullName || entry.actorUserId?.email || 'Unknown admin'}
                {' · '}
                <span title={formatExactDateTime(entry.createdAt)}>{relativeTime(entry.createdAt)}</span>
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
