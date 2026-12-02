import { useState } from 'react'
import { ChevronDown, Download, Trash2, X } from 'lucide-react'
import { AnchoredMenu, MenuItem } from '../ui/AnchoredMenu'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { SETTABLE_STATUSES, STATUS_STYLES } from '../../lib/leadStatus'
import { pluralize } from '../../lib/format'

export function BulkActionBar({ count, onClear, onSetStatus, onExport, onDelete, busy }) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (count === 0) return null

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2">
        <span className="text-sm font-medium text-indigo-900">{pluralize(count, 'lead')} selected</span>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <AnchoredMenu
            width={170}
            renderTrigger={({ toggle }) => (
              <Button variant="secondary" onClick={toggle} disabled={busy}>
                Change status
                <ChevronDown className="h-4 w-4" />
              </Button>
            )}
          >
            {(close) =>
              SETTABLE_STATUSES.map((status) => (
                <MenuItem
                  key={status}
                  onClick={() => {
                    close()
                    onSetStatus(status)
                  }}
                >
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
                  >
                    {status}
                  </span>
                </MenuItem>
              ))
            }
          </AnchoredMenu>

          {/* Spam is just Junk, named the way people actually say it. */}
          <Button variant="secondary" onClick={() => onSetStatus('Junk')} disabled={busy}>
            Mark as spam
          </Button>

          <Button variant="secondary" onClick={onExport} disabled={busy}>
            <Download className="h-4 w-4" />
            Export selected
          </Button>

          <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>

          <button
            type="button"
            onClick={onClear}
            aria-label="Clear selection"
            className="rounded-lg p-1.5 text-indigo-700 hover:bg-indigo-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${pluralize(count, 'lead')}?`}
      >
        <p className="mb-4 text-sm text-slate-600">
          This permanently removes {count === 1 ? 'this lead' : 'these leads'} and every note and status change
          recorded against {count === 1 ? 'it' : 'them'}. This cannot be undone.
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)} className="flex-1">
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={busy}
            onClick={async () => {
              await onDelete()
              setConfirmDelete(false)
            }}
          >
            {busy ? 'Deleting…' : `Delete ${count}`}
          </Button>
        </div>
      </Modal>
    </>
  )
}
