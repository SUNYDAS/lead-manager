import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useClientWebhookEvents } from '../../../hooks/useClients'
import { formatExactDateTime, relativeTime } from '../../../lib/format'

const statusStyles = {
  processed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
}

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'processed', label: 'Processed' },
  { value: 'failed', label: 'Failed' },
  { value: 'pending', label: 'Pending' },
]

// Every submission this client's forms have sent, successful or not. The raw
// payload matters here: a failed event is almost always a form posting field
// names the mapping didn't recognise, and this is where you see them.
export function IntegrationsTab({ clientId }) {
  const [status, setStatus] = useState('')
  const [expanded, setExpanded] = useState(null)
  const { data: events, isLoading } = useClientWebhookEvents(clientId, { limit: 50, status: status || undefined })

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
              status === f.value
                ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {isLoading && <p className="px-4 py-6 text-center text-sm text-slate-400">Loading…</p>}
        {!isLoading && events?.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-slate-400">
            No webhook deliveries yet. Once a form posts to this client's webhook URL, every attempt shows up here.
          </p>
        )}

        {events?.map((event) => {
          const isOpen = expanded === event._id
          return (
            <div key={event._id}>
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : event._id)}
                className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50"
              >
                {isOpen ? (
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                    statusStyles[event.status] || 'bg-slate-100 text-slate-500 ring-slate-200'
                  }`}
                >
                  {event.status}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-slate-700">
                    {event.errorMessage || 'Submission received'}
                  </span>
                  <span className="block text-xs text-slate-400" title={formatExactDateTime(event.receivedAt)}>
                    {relativeTime(event.receivedAt)}
                  </span>
                </span>
              </button>

              {isOpen && (
                <pre className="overflow-x-auto border-t border-slate-100 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700">
                  {JSON.stringify(event.rawPayload, null, 2)}
                </pre>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
