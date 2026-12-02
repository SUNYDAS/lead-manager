import { Link } from 'react-router-dom'
import { useClientActivity } from '../../../hooks/useClients'
import { formatExactDateTime, relativeTime } from '../../../lib/format'
import { AuditFeed } from './AuditFeed'

const typeLabels = {
  note: 'Note',
  status_change: 'Status change',
  follow_up: 'Follow-up',
}

const typeStyles = {
  note: 'bg-slate-100 text-slate-600 ring-slate-200',
  status_change: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  follow_up: 'bg-amber-50 text-amber-700 ring-amber-200',
}

export function ActivityTab({ clientId }) {
  const { data: activities, isLoading } = useClientActivity(clientId)

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Activity across this client's leads</h3>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {isLoading && <p className="px-4 py-6 text-center text-sm text-slate-400">Loading…</p>}
          {!isLoading && activities?.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-slate-400">No activity recorded yet</p>
          )}

          {activities?.map((activity) => (
            <div key={activity._id} className="flex items-start gap-3 px-4 py-3">
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  typeStyles[activity.type] || 'bg-slate-100 text-slate-500 ring-slate-200'
                }`}
              >
                {typeLabels[activity.type] || activity.type}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-700">{activity.body || '—'}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {activity.leadId && (
                    <>
                      <Link to={`/leads/${activity.leadId._id}`} className="hover:text-indigo-600">
                        {activity.leadId.fullName || activity.leadId.email || 'Unnamed lead'}
                      </Link>
                      {' · '}
                    </>
                  )}
                  {activity.userId?.fullName || activity.userId?.email || 'Unknown user'}
                  {' · '}
                  <span title={formatExactDateTime(activity.createdAt)}>{relativeTime(activity.createdAt)}</span>
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-2 text-xs text-slate-400">
          Activity is kept for 30 days, then expires automatically.
        </p>
      </div>

      <AuditFeed clientId={clientId} />
    </div>
  )
}
