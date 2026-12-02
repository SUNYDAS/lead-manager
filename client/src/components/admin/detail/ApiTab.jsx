import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { useRegenerateApiKey } from '../../../hooks/useClients'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { CodeBlock, SecretField } from './SecretField'

export function ApiTab({ clientId, secrets, isLoading, accessKey, onRegenerated }) {
  const regenerate = useRegenerateApiKey()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  async function handleRegenerate() {
    setError('')
    try {
      await regenerate.mutateAsync({ clientId, accessKey })
      setConfirmOpen(false)
      onRegenerated()
    } catch (err) {
      setError(err.body?.error || 'Could not regenerate the API key')
    }
  }

  if (isLoading) return <p className="text-sm text-slate-400">Loading…</p>

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <SecretField
          label="API key"
          value={secrets?.apiKey}
          hint="Identifies this client on every inbound submission. Treat it like a password."
        />

        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          <KeyRound className="h-4 w-4" />
          Regenerate key
        </Button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Sending the key as a header</h3>
        <p className="mb-3 text-sm text-slate-600">
          Preferred wherever the integration allows custom headers — unlike the URL form, the key stays out of
          access logs and referrers.
        </p>
        <CodeBlock>
{`curl -X POST ${secrets?.webhookUrl?.split('?')[0] || ''} \
  -H "X-API-Key: ${secrets?.apiKey || '<api-key>'}" \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Jane Doe","email":"jane@example.com","phone":"555 0100"}'`}
        </CodeBlock>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Responses</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-emerald-700">201</dt>
            <dd className="text-slate-600">Lead stored. Returns its id and the webhook event id.</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-slate-500">400</dt>
            <dd className="text-slate-600">Body was not a JSON object.</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-slate-500">401</dt>
            <dd className="text-slate-600">Key missing or wrong.</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-slate-500">403</dt>
            <dd className="text-slate-600">
              Client is paused or suspended. The key is still valid — flip the status back to accept leads again.
            </dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-slate-500">422</dt>
            <dd className="text-slate-600">
              Nothing usable in the payload. The attempt is still recorded under Integrations.
            </dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 font-mono text-xs text-slate-500">429</dt>
            <dd className="text-slate-600">Over 60 submissions in a minute for this key.</dd>
          </div>
        </dl>
      </section>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Regenerate API key?">
        <p className="mb-4 text-sm text-slate-600">
          The current key stops working immediately, and every form using it will fail to send leads until it is
          updated with the new one.
        </p>
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)} className="flex-1">
            Cancel
          </Button>
          <Button variant="danger" onClick={handleRegenerate} disabled={regenerate.isPending} className="flex-1">
            {regenerate.isPending ? 'Regenerating…' : 'Regenerate key'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
