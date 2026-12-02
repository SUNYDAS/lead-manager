import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Menu } from 'lucide-react'
import { useBreadcrumbTrail } from '../../context/BreadcrumbContext'
import { NotificationBell } from './NotificationBell'
import { ProfileMenu } from './ProfileMenu'

// Only real ancestors appear here. There is no dashboard route — '/' redirects
// straight to the role's landing page — so the section is the root crumb, and
// the trailing one is whatever record the open page published.
const SECTIONS = [
  { prefix: '/clients', label: 'Clients' },
  { prefix: '/leads', label: 'Leads' },
  { prefix: '/notifications', label: 'Notifications' },
  { prefix: '/team', label: 'Team' },
  { prefix: '/support', label: 'Support' },
  { prefix: '/settings', label: 'Settings' },
]

export function Topbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const trail = useBreadcrumbTrail()
  const section = SECTIONS.find((s) => pathname.startsWith(s.prefix))

  // A detail route is the section path plus one segment.
  const isDetail = Boolean(section) && pathname.replace(section.prefix, '').replace(/^\//, '').length > 0

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur md:px-6">
      <button className="md:hidden" onClick={onMenuClick} aria-label="Open menu">
        <Menu className="h-5 w-5 text-slate-600" />
      </button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        {section && (
          <>
            {isDetail ? (
              <Link to={section.prefix} className="text-slate-500 hover:text-slate-700">
                {section.label}
              </Link>
            ) : (
              <span className="font-medium text-slate-700">{section.label}</span>
            )}

            {isDetail && (
              <>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                <span className="truncate font-medium text-slate-700">{trail || 'Detail'}</span>
              </>
            )}
          </>
        )}
      </nav>

      <NotificationBell />
      <ProfileMenu />
    </header>
  )
}
