import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as leadsApi from '../api/leads.api'

export function useLeads(filters) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: () => leadsApi.listLeads(filters),
    placeholderData: (previous) => previous,
  })
}

export function useLeadStats(filters) {
  return useQuery({
    queryKey: ['lead-stats', filters],
    queryFn: () => leadsApi.getLeadStats(filters),
  })
}

export function useLead(id) {
  return useQuery({
    queryKey: ['leads', id],
    queryFn: () => leadsApi.getLead(id),
    enabled: Boolean(id),
  })
}

export function useUpdateLeadStatus(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status) => leadsApi.updateLeadStatus(id, status),
    onSuccess: (updatedLead) => {
      queryClient.setQueryData(['leads', id], updatedLead)
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['lead-stats'] })
      queryClient.invalidateQueries({ queryKey: ['activities', id] })
    },
  })
}

export function useUpdateFollowUp(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (followUpDate) => leadsApi.updateFollowUp(id, followUpDate),
    onSuccess: (updatedLead) => {
      queryClient.setQueryData(['leads', id], updatedLead)
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['activities', id] })
    },
  })
}

export function useActivities(leadId) {
  return useQuery({
    queryKey: ['activities', leadId],
    queryFn: () => leadsApi.listActivities(leadId),
    enabled: Boolean(leadId),
  })
}

export function useAddNote(leadId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body) => leadsApi.addNote(leadId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities', leadId] })
    },
  })
}

// Bulk writes touch rows across the whole list, so the cached list, the stat
// strip and the notification count all have to be considered stale.
function invalidateLeadViews(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['leads'] })
  queryClient.invalidateQueries({ queryKey: ['lead-stats'] })
  queryClient.invalidateQueries({ queryKey: ['notifications'] })
}

export function useBulkUpdateStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, status }) => leadsApi.bulkUpdateStatus(ids, status),
    onSuccess: () => invalidateLeadViews(queryClient),
  })
}

export function useBulkDeleteLeads() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids) => leadsApi.bulkDeleteLeads(ids),
    onSuccess: () => invalidateLeadViews(queryClient),
  })
}

// Used by the list, where there is no single lead id to key the mutation to.
export function useSetLeadStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }) => leadsApi.updateLeadStatus(id, status),
    onSuccess: (lead) => {
      queryClient.setQueryData(['leads', lead._id], lead)
      invalidateLeadViews(queryClient)
    },
  })
}

export function useDuplicates(leadId) {
  return useQuery({
    queryKey: ['duplicates', leadId],
    queryFn: () => leadsApi.listDuplicates(leadId),
    enabled: Boolean(leadId),
  })
}
