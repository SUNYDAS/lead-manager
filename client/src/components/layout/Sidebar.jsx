import { NavLink } from 'react-router-dom'
import { Building2, LayoutList, LifeBuoy, Settings, Users, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Logo } from '../ui/Logo'

// Notifications deliberately isn't here — it lives as a bell in the top bar,
// where a count badge is glanceable from every page.
const navByRole = {
  AGENCY_ADMIN: [
    { to: '/clients', label: 'Clients', icon: Building2 },
    { to: '/leads', label: 'Leads', icon: LayoutList },
    { to: '/team', label: 'Team', icon: Users },
    { to: '/support', label: 'Support', icon: LifeBuoy },
    { to: '/settings', label: 'Settings', icon: Settings },
  ],
  CLIENT_USER: [{ to: '/leads', label: 'Leads', icon: LayoutList }],
}

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
  }`

export function Sidebar({ open, onClose }) {
  const { user } = useAuth()
  const items = navByRole[user.role] ?? []

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <Logo mark="h-7 w-7" text="text-base" />
          <button className="md:hidden" onClick={onClose} aria-label="Close menu">
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        {user.role === 'CLIENT_USER' && user.clientName && (
          <div className="mx-3 mb-3 rounded-lg bg-slate-50 px-3 py-2">
            <p className="truncate text-sm font-medium text-slate-800">{user.clientName}</p>
          </div>
        )}

        <nav className="flex-1 space-y-1 px-3 pb-4">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
