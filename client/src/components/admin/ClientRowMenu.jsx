import { Eye, KeyRound, ListChecks, MoreVertical, Trash2, UserPlus } from 'lucide-react'
import { AnchoredMenu, MenuItem } from '../ui/AnchoredMenu'

export function ClientRowMenu({ onViewLeads, onViewAsClient, onRegenerateKey, onAddUser, onDelete }) {
  return (
    <AnchoredMenu
      align="right"
      width={196}
      renderTrigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Client actions"
          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem icon={ListChecks} onClick={() => { close(); onViewLeads() }}>
            View leads
          </MenuItem>
          <MenuItem icon={Eye} onClick={() => { close(); onViewAsClient() }}>
            View as client
          </MenuItem>
          <MenuItem icon={KeyRound} onClick={() => { close(); onRegenerateKey() }}>
            Regenerate API key
          </MenuItem>
          <MenuItem icon={UserPlus} onClick={() => { close(); onAddUser() }}>
            Add another user
          </MenuItem>
          <div className="my-1 border-t border-slate-100" />
          <MenuItem icon={Trash2} danger onClick={() => { close(); onDelete() }}>
            Delete client
          </MenuItem>
        </>
      )}
    </AnchoredMenu>
  )
}
