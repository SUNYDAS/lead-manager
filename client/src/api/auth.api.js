import { apiRequest } from './http'

export function login(email, password, role) {
  return apiRequest('/auth/login', { method: 'POST', body: { email, password, role } })
}

export function logout() {
  return apiRequest('/auth/logout', { method: 'POST' })
}

export function refresh() {
  return apiRequest('/auth/refresh', { method: 'POST' })
}

export function getMe() {
  return apiRequest('/users/me')
}

// Sent with the impersonation token still in hand — the server reads the
// session's audit id from it and stamps the end.
export function endViewAs() {
  return apiRequest('/auth/view-as/end', { method: 'POST' })
}
