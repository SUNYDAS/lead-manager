import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as clientsApi from '../api/clients.api'

export function useClients({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['clients'],
    queryFn: clientsApi.listClients,
    enabled,
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, accessKey }) => clientsApi.createClient({ name, accessKey }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useVerifyAccessKey() {
  return useMutation({
    mutationFn: ({ clientId, accessKey }) => clientsApi.verifyAccessKey(clientId, accessKey),
  })
}

export function useSetAccessKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ clientId, accessKey }) => clientsApi.setAccessKey(clientId, accessKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useRevealApiKey() {
  return useMutation({
    mutationFn: ({ clientId, accessKey }) => clientsApi.revealApiKey(clientId, accessKey),
  })
}

export function useRegenerateApiKey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ clientId, accessKey }) => clientsApi.regenerateApiKey(clientId, accessKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useSetClientStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ clientId, status, accessKey }) => clientsApi.setClientStatus(clientId, status, accessKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useCreateClientUser() {
  return useMutation({
    mutationFn: (payload) => clientsApi.createClientUser(payload),
  })
}

export function useDeleteClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ clientId, confirmName, accessKey }) =>
      clientsApi.deleteClient(clientId, confirmName, accessKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useClientOverview(clientId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-overview', clientId],
    queryFn: () => clientsApi.getClientOverview(clientId),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useClientUsers(clientId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-users', clientId],
    queryFn: () => clientsApi.listClientUsers(clientId),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useClientWebhookEvents(clientId, options = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-webhook-events', clientId, options],
    queryFn: () => clientsApi.listClientWebhookEvents(clientId, options),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useClientActivity(clientId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-activity', clientId],
    queryFn: () => clientsApi.listClientActivity(clientId),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useResetUserPassword(clientId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, accessKey, newPassword }) =>
      clientsApi.resetUserPassword(clientId, userId, { accessKey, newPassword }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['client-users', clientId] }),
  })
}

export function useClient(clientId) {
  return useQuery({
    queryKey: ['clients', clientId],
    queryFn: () => clientsApi.getClient(clientId),
    enabled: Boolean(clientId),
  })
}

// The detail page shows the API key and webhook URL outright, so it holds the
// access key for the visit and re-presents it here. Kept out of the cache once
// the page is gone: no retry, no refetch on focus, and it dies with the tab.
export function useClientSecrets(clientId, accessKey) {
  return useQuery({
    queryKey: ['client-secrets', clientId],
    queryFn: () => clientsApi.revealApiKey(clientId, accessKey),
    enabled: Boolean(clientId) && Boolean(accessKey),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
}

export function useClientOnboarding(clientId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-onboarding', clientId],
    queryFn: () => clientsApi.getClientOnboarding(clientId),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useClientAudit(clientId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['client-audit', clientId],
    queryFn: () => clientsApi.listClientAudit(clientId),
    enabled: Boolean(clientId) && enabled,
  })
}

export function useStartViewAs() {
  return useMutation({
    mutationFn: ({ clientId, accessKey, userId }) => clientsApi.startViewAs(clientId, accessKey, userId),
  })
}
