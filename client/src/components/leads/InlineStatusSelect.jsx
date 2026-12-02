import { Check, ChevronDown } from 'lucide-react'
import { AnchoredMenu } from '../ui/AnchoredMenu'
import { StatusBadge } from './StatusBadge'
import { SETTABLE_STATUSES, STATUS_STYLES } from '../../lib/leadStatus'

// The badge itself is the control, so a status can be changed from the list
// without opening the lead. Portalled, so the table's overflow doesn't clip it.
export function InlineStatusSelect({ lead, onChange, saving }) {
  return (
    <AnchoredMenu
      width={160}
      renderTrigger={({ toggle }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
          disabled={saving}
          className="flex items-center gap-1 disabled:opacity-60"
          aria-label="Change status"
        >
          <StatusBadge status={lead.status} lead={lead} />
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      )}
    >
      {(close) =>
        SETTABLE_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation()
              close()
              if (status !== lead.status) onChange(status)
            }}
            className="flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-slate-50"
          >
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
            >
              {status}
            </span>
            {status === lead.status && <Check className="h-3.5 w-3.5 text-indigo-600" />}
          </button>
        ))
      }
    </AnchoredMenu>
  )
}
