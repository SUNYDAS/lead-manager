import { Check, ChevronDown } from 'lucide-react'
import { AnchoredMenu } from '../ui/AnchoredMenu'

// Values match the server enum; labels are what the admin reads.
const CLIENT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'trial', label: 'Trial' },
  { value: 'onboarding', label: 'Onboarding' },
]

const styles = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  paused: 'bg-amber-50 text-amber-700 ring-amber-200',
  suspended: 'bg-red-50 text-red-700 ring-red-200',
  trial: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  onboarding: 'bg-sky-50 text-sky-700 ring-sky-200',
}

function labelFor(status) {
  return CLIENT_STATUSES.find((s) => s.value === status)?.label || status
}

export function ClientStatusSelect({ status, onSelect, disabled }) {
  return (
    <AnchoredMenu
      width={172}
      renderTrigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          disabled={disabled}
          className="flex items-center gap-1 disabled:opacity-60"
          aria-label="Change status"
        >
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
              styles[status] || 'bg-slate-100 text-slate-500 ring-slate-200'
            }`}
          >
            {labelFor(status)}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      )}
    >
      {(close) =>
        CLIENT_STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="menuitem"
            onClick={() => {
              close()
              if (s.value !== status) onSelect(s.value)
            }}
            className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-slate-50 ${
              s.value === status ? 'font-medium text-slate-900' : 'text-slate-600'
            }`}
          >
            {s.label}
            {s.value === status && <Check className="h-3.5 w-3.5 text-indigo-600" />}
          </button>
        ))
      }
    </AnchoredMenu>
  )
}
