import { AlertTriangle } from 'lucide-react'
import { STATUS_STYLES, hoursWaiting, isStale } from '../../lib/leadStatus'

export function StatusBadge({ status, lead }) {
  const stale = lead ? isStale(lead) : false

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
          STATUS_STYLES[status] || STATUS_STYLES.Pending
        }`}
      >
        {status}
      </span>

      {stale && (
        <span
          className="inline-flex items-center gap-1 text-xs font-medium text-red-600"
          title={`Unworked for ${hoursWaiting(lead)} hours`}
        >
          <AlertTriangle className="h-3 w-3" />
          {hoursWaiting(lead)}h
        </span>
      )}
    </span>
  )
}
