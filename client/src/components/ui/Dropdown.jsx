import { Check, ChevronDown } from 'lucide-react'
import { AnchoredMenu } from './AnchoredMenu'

// Replaces the native <select>, which renders differently in every browser and
// sits heavily next to the rest of this UI. Built on the same portalled menu as
// the other dropdowns, so a filter opening over a table doesn't get clipped.
export function Dropdown({ value, onChange, options, placeholder = 'Select…', width = 200, className = '' }) {
  const selected = options.find((o) => o.value === value)

  return (
    <AnchoredMenu
      width={width}
      renderTrigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm transition-colors ${
            open ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-300 hover:border-slate-400'
          } ${selected ? 'text-slate-900' : 'text-slate-500'} ${className}`}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
      )}
    >
      {(close) =>
        options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="menuitem"
            onClick={() => {
              close()
              if (option.value !== value) onChange(option.value)
            }}
            className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-slate-50 ${
              option.value === value ? 'font-medium text-slate-900' : 'text-slate-600'
            }`}
          >
            <span className="truncate">{option.label}</span>
            {option.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
          </button>
        ))
      }
    </AnchoredMenu>
  )
}
