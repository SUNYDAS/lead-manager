import { apiRequest, apiRequestBlob } from './http'

function buildFilterParams(filters = {}) {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters.dateTo) params.set('dateTo', filters.dateTo)
  if (filters.search) params.set('search', filters.search)
  if (filters.clientId) params.set('clientId', filters.clientId)
  return params
}

export function listLeads(filters = {}) {
  const params = buildFilterParams(filters)
  if (filters.sortBy) params.set('sortBy', filters.sortBy)
  if (filters.sortDir) params.set('sortDir', filters.sortDir)
  if (filters.page) params.set('page', filters.page)
  if (filters.limit) params.set('limit', filters.limit)

  const qs = params.toString()
  return apiRequest(`/leads${qs ? `?${qs}` : ''}`)
}

export function getLeadStats(filters = {}) {
  const params = buildFilterParams(filters)
  const qs = params.toString()
  return apiRequest(`/leads/stats${qs ? `?${qs}` : ''}`)
}

// An explicit id list wins over the filters, so "export selected" sends the
// rows that were ticked rather than re-running the query behind them.
export async function exportLeadsCsv(filters = {}, ids) {
  const params = buildFilterParams(filters)
  if (ids?.length) params.set('ids', ids.join(','))
  const qs = params.toString()
  const blob = await apiRequestBlob(`/leads/export${qs ? `?${qs}` : ''}`)

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `leads-${Date.now()}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function getLead(id) {
  return apiRequest(`/leads/${id}`)
}

export function updateLeadStatus(id, status) {
  return apiRequest(`/leads/${id}/status`, { method: 'PATCH', body: { status } })
}

export function updateFollowUp(id, followUpDate) {
  return apiRequest(`/leads/${id}/follow-up`, { method: 'PATCH', body: { followUpDate } })
}

export function listActivities(leadId) {
  return apiRequest(`/leads/${leadId}/activities`)
}

export function addNote(leadId, body) {
  return apiRequest(`/leads/${leadId}/activities`, { method: 'POST', body: { body } })
}

export function bulkUpdateStatus(ids, status) {
  return apiRequest('/leads/bulk/status', { method: 'PATCH', body: { ids, status } })
}

export function bulkDeleteLeads(ids) {
  return apiRequest('/leads/bulk/delete', { method: 'POST', body: { ids } })
}

export function listDuplicates(leadId) {
  return apiRequest(`/leads/${leadId}/duplicates`)
}
