import { NavLink } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useNotifications } from '../../hooks/useNotifications'

export function NotificationBell() {
  const { data } = useNotifications()
  const count = data?.count ?? 0

  return (
    <NavLink
      to="/notifications"
      aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      className={({ isActive }) =>
        `relative rounded-lg p-1.5 transition-colors ${
          isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
        }`
      }
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        // Anchored to the icon rather than sitting inline, so a two-digit count
        // doesn't shift the profile menu beside it.
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </NavLink>
  )
}
