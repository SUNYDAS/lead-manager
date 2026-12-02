import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  useClient,
  useClientSecrets,
  useSetAccessKey,
  useVerifyAccessKey,
} from '../../hooks/useClients'
import { getAccessKey, rememberAccessKey } from '../../lib/accessKeyVault'
import { useSetBreadcrumb } from '../../context/BreadcrumbContext'
import { AccessKeyPrompt } from '../../components/admin/AccessKeyPrompt'
import { OverviewTab } from '../../components/admin/detail/OverviewTab'
import { LeadsTab } from '../../components/admin/detail/LeadsTab'
import { IntegrationsTab } from '../../components/admin/detail/IntegrationsTab'
import { UsersTab } from '../../components/admin/detail/UsersTab'
import { ApiTab } from '../../components/admin/detail/ApiTab'
import { WebhookTab } from '../../components/admin/detail/WebhookTab'
import { ActivityTab } from '../../components/admin/detail/ActivityTab'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'leads', label: 'Leads' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'users', label: 'Users' },
  { id: 'api', label: 'API' },
  { id: 'webhook', label: 'Webhook' },
  { id: 'activity', label: 'Activity' },
]

export function ClientDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Arriving from the client list, the key is already in the vault. Arriving by
  // URL or after a reload it isn't, and the page asks for it before rendering.
  const [accessKey, setAccessKey] = useState(() => getAccessKey(id))
  const [tab, setTab] = useState('overview')

  const { data: client, isLoading: clientLoading, error: clientError } = useClient(id)
  useSetBreadcrumb(client?.name || null)
  const verifyAccessKey = useVerifyAccessKey()
  const setClientAccessKey = useSetAccessKey()
  const {
    data: secrets,
    isLoading: secretsLoading,
    refetch: refetchSecrets,
  } = useClientSecrets(id, accessKey)

  async function handleUnlock(key) {
    if (client && !client.hasAccessKey) {
      await setClientAccessKey.mutateAsync({ clientId: id, accessKey: key })
    } else {
      await verifyAccessKey.mutateAsync({ clientId: id, accessKey: key })
    }
    rememberAccessKey(id, key)
    setAccessKey(key)
  }

  if (clientLoading) {
    return <p className="text-sm text-slate-400">Loading…</p>
  }

  if (clientError || !client) {
    return (
      <div>
        <p className="text-sm text-slate-500">That client could not be loaded.</p>
        <Link to="/clients" className="mt-2 inline-block text-sm font-medium text-indigo-600">
          Back to clients
        </Link>
      </div>
    )
  }

  if (!accessKey) {
    return (
      <AccessKeyPrompt
        open
        client={client}
        title={`Open ${client.name}`}
        description={`Enter the access key for ${client.name} to open its details. The key is held for this visit only — reloading asks again.`}
        onSubmit={handleUnlock}
        onClose={() => navigate('/clients')}
      />
    )
  }

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">{client.name}</h2>
        <p className="text-sm text-slate-500">
          Everything for this client — keys, integrations, logins and history
        </p>
      </div>

      <div className="mb-5 overflow-x-auto border-b border-slate-200">
        <nav className="flex min-w-max gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && <OverviewTab clientId={id} />}
      {tab === 'leads' && <LeadsTab clientId={id} />}
      {tab === 'integrations' && <IntegrationsTab clientId={id} />}
      {tab === 'users' && <UsersTab clientId={id} accessKey={accessKey} />}
      {tab === 'api' && (
        <ApiTab
          clientId={id}
          secrets={secrets}
          isLoading={secretsLoading}
          accessKey={accessKey}
          onRegenerated={refetchSecrets}
        />
      )}
      {tab === 'webhook' && <WebhookTab secrets={secrets} isLoading={secretsLoading} />}
      {tab === 'activity' && <ActivityTab clientId={id} />}
    </div>
  )
}
