import { LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AnchoredMenu, MenuItem } from '../ui/AnchoredMenu'

function initials(name, email) {
  const source = (name || '').trim()
  if (source) {
    const parts = source.split(/\s+/)
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
  }
  return (email || '?').slice(0, 2).toUpperCase()
}

export function ProfileMenu() {
  const { user, logout } = useAuth()
  const displayName = user.fullName?.trim() || user.email

  return (
    <AnchoredMenu
      align="right"
      width={232}
      renderTrigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Account menu"
          className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-slate-100"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
            {initials(user.fullName, user.email)}
          </span>
          <span className="hidden max-w-[10rem] truncate text-sm font-medium text-slate-700 sm:block">
            {displayName}
          </span>
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="truncate text-sm font-medium text-slate-900">{displayName}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <MenuItem
            icon={LogOut}
            onClick={() => {
              close()
              logout()
            }}
          >
            Log out
          </MenuItem>
        </>
      )}
    </AnchoredMenu>
  )
}
