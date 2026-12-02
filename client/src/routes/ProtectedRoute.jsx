import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ roles }) {
  const { user, status } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">Loading…</div>
    )
  }

  if (status === 'guest') {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
