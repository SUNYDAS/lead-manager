import { apiRequest } from './http'

export function listClients() {
  return apiRequest('/clients')
}

export function getClient(clientId) {
  return apiRequest(`/clients/${clientId}`)
}

export function createClient({ name, accessKey }) {
  return apiRequest('/clients', { method: 'POST', body: { name, accessKey } })
}

// Standalone gate for actions that don't hit a client endpoint of their own.
export function verifyAccessKey(clientId, accessKey) {
  return apiRequest(`/clients/${clientId}/access-key/verify`, { method: 'POST', body: { accessKey } })
}

// One-time bootstrap for clients created before access keys existed.
export function setAccessKey(clientId, accessKey) {
  return apiRequest(`/clients/${clientId}/access-key`, { method: 'POST', body: { accessKey } })
}

// The API key never arrives with the client list — it has to be unlocked.
export function revealApiKey(clientId, accessKey) {
  return apiRequest(`/clients/${clientId}/api-key/reveal`, { method: 'POST', body: { accessKey } })
}

export function regenerateApiKey(clientId, accessKey) {
  return apiRequest(`/clients/${clientId}/api-key/regenerate`, { method: 'POST', body: { accessKey } })
}

export function setClientStatus(clientId, status, accessKey) {
  return apiRequest(`/clients/${clientId}/status`, { method: 'PATCH', body: { status, accessKey } })
}

export function createClientUser({ email, password, fullName, clientId }) {
  return apiRequest('/users', {
    method: 'POST',
    body: { email, password, fullName, role: 'CLIENT_USER', clientId },
  })
}

export function deleteClient(clientId, confirmName, accessKey) {
  return apiRequest(`/clients/${clientId}`, { method: 'DELETE', body: { confirmName, accessKey } })
}

export function getClientOverview(clientId) {
  return apiRequest(`/clients/${clientId}/overview`)
}

export function listClientUsers(clientId) {
  return apiRequest(`/clients/${clientId}/users`)
}

export function listClientWebhookEvents(clientId, { limit = 25, status } = {}) {
  const params = new URLSearchParams()
  params.set('limit', limit)
  if (status) params.set('status', status)
  return apiRequest(`/clients/${clientId}/webhook-events?${params}`)
}

export function listClientActivity(clientId, { limit = 50 } = {}) {
  return apiRequest(`/clients/${clientId}/activity?limit=${limit}`)
}

// Returns the new password exactly once — there is no way to read it back.
export function resetUserPassword(clientId, userId, { accessKey, newPassword }) {
  return apiRequest(`/clients/${clientId}/users/${userId}/reset-password`, {
    method: 'POST',
    body: { accessKey, newPassword },
  })
}

export function startViewAs(clientId, accessKey, userId) {
  return apiRequest(`/clients/${clientId}/view-as`, { method: 'POST', body: { accessKey, userId } })
}

export function getClientOnboarding(clientId) {
  return apiRequest(`/clients/${clientId}/onboarding`)
}

export function listClientAudit(clientId, { limit = 50 } = {}) {
  return apiRequest(`/clients/${clientId}/audit?limit=${limit}`)
}
