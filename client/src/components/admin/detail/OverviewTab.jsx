import { Link } from 'react-router-dom'
import { useClientOverview } from '../../../hooks/useClients'
import { formatExactDateTime, relativeTime } from '../../../lib/format'
import { StatTile } from './StatTile'
import { Field } from './SecretField'
import { OnboardingChecklist } from './OnboardingChecklist'

const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Junk']

export function OverviewTab({ clientId }) {
  const { data, isLoading } = useClientOverview(clientId)

  if (isLoading) return <p className="text-sm text-slate-400">Loading…</p>
  if (!data) return <p className="text-sm text-slate-400">Nothing to show.</p>

  const { client, leads, users, webhook } = data
  const failed = webhook.byStatus.failed || 0

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total leads" value={leads.total} />
        <StatTile label="New" value={leads.byStatus.New || 0} />
        <StatTile label="Converted" value={leads.byStatus.Converted || 0} tone="good" />
        <StatTile label="Failed deliveries" value={failed} tone={failed > 0 ? 'bad' : 'muted'} />
      </div>

      <OnboardingChecklist clientId={clientId} />

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Leads by status</h3>
        <div className="grid gap-3 sm:grid-cols-5">
          {LEAD_STATUSES.map((status) => (
            <div key={status}>
              <p className="text-xs text-slate-400">{status}</p>
              <p className="text-base font-medium text-slate-900">{leads.byStatus[status] || 0}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Account</h3>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Client name">{client.name}</Field>
          <Field label="Status">{client.status}</Field>
          <Field label="Access key">{client.hasAccessKey ? 'Set' : 'Not set'}</Field>
          <Field label="Created">{formatExactDateTime(client.createdAt)}</Field>
          <Field label="User logins">{users.total}</Field>
          <Field label="Client ID">
            <span className="font-mono text-xs">{client._id}</span>
          </Field>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Most recent</h3>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="Last lead">
            {leads.latest ? (
              <>
                {leads.latest.fullName || leads.latest.email || 'Unnamed lead'}{' '}
                <span className="text-slate-400">· {relativeTime(leads.latest.createdAt)}</span>
              </>
            ) : (
              <span className="text-slate-400">No leads yet</span>
            )}
          </Field>
          <Field label="Last webhook delivery">
            {webhook.latest ? (
              <>
                {webhook.latest.status}{' '}
                <span className="text-slate-400">· {relativeTime(webhook.latest.receivedAt)}</span>
              </>
            ) : (
              <span className="text-slate-400">Nothing received yet</span>
            )}
          </Field>
        </dl>

        <Link
          to={`/leads?clientId=${clientId}`}
          className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          Open this client's leads →
        </Link>
      </section>
    </div>
  )
}
