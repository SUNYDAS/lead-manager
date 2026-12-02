import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { SETTABLE_STATUSES as STATUSES } from '../../lib/leadStatus'

export function StatusPicker({ status, onChange, saving, justSaved }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  function select(next) {
    setOpen(false)
    if (next !== status) onChange(next)
  }

  return (
    <div className="relative flex items-center gap-2" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={saving}
        className="flex items-center gap-1 rounded-full disabled:opacity-60"
      >
        <StatusBadge status={status} />
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {justSaved && !open && (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
          <Check className="h-3 w-3" />
          Saved
        </span>
      )}

      {open && (
        <div className="absolute left-0 top-full z-10 mt-1 w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => select(s)}
              className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-slate-50 ${
                s === status ? 'font-medium text-slate-900' : 'text-slate-600'
              }`}
            >
              {s}
              {s === status && <Check className="h-3.5 w-3.5 text-indigo-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
