import { createContext, useContext, useEffect, useState } from 'react'

// The trailing crumb on a detail route is a record's name, which only the page
// itself knows. Rather than teach the layout how to fetch clients and leads,
// the page publishes its own label here and the top bar renders it.
const BreadcrumbContext = createContext(null)

export function BreadcrumbProvider({ children }) {
  const [trail, setTrail] = useState(null)
  return <BreadcrumbContext.Provider value={{ trail, setTrail }}>{children}</BreadcrumbContext.Provider>
}

export function useBreadcrumbTrail() {
  return useContext(BreadcrumbContext)?.trail ?? null
}

// Clears on unmount so a stale name can't outlive the page that set it.
export function useSetBreadcrumb(label) {
  const ctx = useContext(BreadcrumbContext)
  const setTrail = ctx?.setTrail

  useEffect(() => {
    if (!setTrail) return undefined
    setTrail(label || null)
    return () => setTrail(null)
  }, [setTrail, label])
}
