import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { Bell, Clock } from 'lucide-react'
import { useNotifications } from '../hooks/useNotifications'
import { relativeTime, formatExactDateTime } from '../lib/format'

export function NotificationsPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useNotifications()
  const notifications = data?.notifications ?? []

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifications"
        description="Follow-ups that are due or coming up within 24 hours"
      />

      {isLoading && <p className="text-sm text-slate-400">Loading…</p>}

      {!isLoading && notifications.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <Bell className="mx-auto mb-3 h-6 w-6 text-slate-300" />
          <p className="text-sm text-slate-500">No upcoming follow-ups. You're all caught up.</p>
        </div>
      )}

      <ul className="space-y-2">
        {notifications.map((n) => (
          <li key={n.leadId}>
            <button
              onClick={() => navigate(`/leads/${n.leadId}`)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-indigo-300 hover:bg-indigo-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{n.fullName || 'Unnamed lead'}</p>
                {n.clientName && <p className="truncate text-xs text-slate-400">{n.clientName}</p>}
              </div>
              <div
                className={`flex shrink-0 items-center gap-1 text-xs font-medium ${
                  n.overdue ? 'text-red-600' : 'text-amber-600'
                }`}
                title={formatExactDateTime(n.followUpDate)}
              >
                <Clock className="h-3.5 w-3.5" />
                {n.overdue ? 'Overdue' : relativeTime(n.followUpDate)}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
