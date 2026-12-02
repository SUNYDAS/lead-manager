const BASE_URL = '/api/v1'

let accessToken = null
let refreshInFlight = null
let impersonating = false

export function setAccessToken(token) {
  accessToken = token
}

// While viewing as a client the token in hand is a short-lived impersonation
// token and the refresh cookie still belongs to the admin. Refreshing on a 401
// would quietly swap the session back to the admin mid-page — the screen would
// keep saying "viewing as" while the requests behind it were no longer scoped
// to the client. Better to surface the expiry and let the UI exit deliberately.
export function setImpersonating(value) {
  impersonating = value
}

export function getAccessToken() {
  return accessToken
}

class ApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.status = status
    this.body = body
  }
}

async function rawRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json().catch(() => null) : null

  if (!res.ok) {
    throw new ApiError(data?.error || res.statusText, res.status, data)
  }
  return data
}

async function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = rawRequest('/auth/refresh', { method: 'POST' })
      .then((data) => {
        setAccessToken(data.accessToken)
        return data.accessToken
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

// Transparently retries once after a silent token refresh on 401 —
// callers never need to know the access token expired mid-session.
export async function apiRequest(path, options) {
  try {
    return await rawRequest(path, options)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && path !== '/auth/refresh' && !impersonating) {
      await refreshAccessToken()
      return rawRequest(path, options)
    }
    throw err
  }
}

async function rawRequestBlob(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  })
  if (!res.ok) {
    throw new ApiError(res.statusText, res.status, null)
  }
  return res.blob()
}

// For file downloads (CSV export) — same auth/refresh handling as
// apiRequest, but resolves to a Blob instead of parsed JSON.
export async function apiRequestBlob(path) {
  try {
    return await rawRequestBlob(path)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && !impersonating) {
      await refreshAccessToken()
      return rawRequestBlob(path)
    }
    throw err
  }
}

export { ApiError }
