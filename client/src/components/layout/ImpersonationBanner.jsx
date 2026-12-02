import { useState } from 'react'
import { Eye } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

// Deliberately loud and always on top. The whole risk of impersonation is
// forgetting you are in it, so this never collapses and never scrolls away.
export function ImpersonationBanner() {
  const { viewAs, stopViewAs } = useAuth()
  const [exiting, setExiting] = useState(false)

  if (!viewAs) return null

  const who = viewAs.user?.fullName || viewAs.user?.email

  async function handleExit() {
    setExiting(true)
    try {
      await stopViewAs()
    } finally {
      setExiting(false)
    }
  }

  return (
    <div className="flex items-center gap-3 bg-amber-500 px-4 py-2 text-sm text-white md:px-6">
      <Eye className="h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1 truncate">
        Viewing as <strong className="font-semibold">{who}</strong> ({viewAs.clientName})
        <span className="ml-2 rounded-full bg-white/25 px-2 py-0.5 text-xs font-medium">read-only</span>
      </p>
      <button
        type="button"
        onClick={handleExit}
        disabled={exiting}
        className="shrink-0 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-50 disabled:opacity-60"
      >
        {exiting ? 'Exiting…' : 'Exit'}
      </button>
    </div>
  )
}
