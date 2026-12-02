import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as authApi from '../api/auth.api'
import { setAccessToken, setImpersonating } from '../api/http'
import { queryClient } from '../lib/queryClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'authenticated' | 'guest'
  // Non-null only while an admin is viewing a client's portal.
  const [viewAs, setViewAs] = useState(null)

  useEffect(() => {
    // On a fresh page load there's no in-memory access token, but the
    // httpOnly refresh cookie may still be valid — try to restore the session.
    ;(async () => {
      try {
        const { accessToken } = await authApi.refresh()
        setAccessToken(accessToken)
        const me = await authApi.getMe()
        setUser(me)
        setStatus('authenticated')
      } catch {
        setAccessToken(null)
        setStatus('guest')
      }
    })()
  }, [])

  const login = useCallback(async (email, password, role) => {
    const data = await authApi.login(email, password, role)
    setAccessToken(data.accessToken)
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  // Swaps the in-memory token for a short-lived impersonation one. The admin’s
  // refresh cookie is untouched, so exiting is a plain refresh back to it.
  const startViewAs = useCallback((session) => {
    // Everything cached so far was fetched as the admin. Left in place, the
    // client's portal would render the admin's data until each query refetched.
    queryClient.clear()
    setAccessToken(session.accessToken)
    setImpersonating(true)
    setUser(session.user)
    setViewAs({ clientId: session.clientId, clientName: session.clientName, user: session.user })
  }, [])

  const stopViewAs = useCallback(async () => {
    try {
      await authApi.endViewAs()
    } catch {
      // An unrecorded end is not a reason to strand the admin in the portal.
    }

    setImpersonating(false)
    queryClient.clear()

    try {
      const { accessToken } = await authApi.refresh()
      setAccessToken(accessToken)
      const me = await authApi.getMe()
      setUser(me)
      setViewAs(null)
      setStatus('authenticated')
    } catch {
      // The admin session itself expired while they were inside the portal.
      setAccessToken(null)
      setUser(null)
      setViewAs(null)
      setStatus('guest')
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setAccessToken(null)
      setImpersonating(false)
      setUser(null)
      setViewAs(null)
      setStatus('guest')
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, status, viewAs, login, logout, startViewAs, stopViewAs }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
