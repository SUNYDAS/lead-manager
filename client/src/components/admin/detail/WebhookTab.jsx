import { CodeBlock, Field, SecretField } from './SecretField'

// The field names the ingestion mapping recognises. Mirrors the key lists in
// server/src/controllers/webhook.controller.js — if those change, change these.
const MAPPING = [
  { column: 'fullName', keys: 'fullname, full-name, your-name, name, yourname, fname, first-name' },
  { column: 'email', keys: 'email, your-email, youremail, e-mail, email-address' },
  { column: 'phone', keys: 'phone, your-phone, tel, telephone, mobile, contact-number, number, whatsapp, …' },
  { column: 'sourceUrl', keys: 'url, page-url, source-url, sourceurl, referrer, referer' },
  { column: 'formName', keys: 'formName, form_name, form_title, or form_id → "Form #12"' },
]

export function WebhookTab({ secrets, isLoading }) {
  if (isLoading) return <p className="text-sm text-slate-400">Loading…</p>

  const endpoint = secrets?.webhookUrl?.split('?')[0] || ''

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <SecretField
          label="Webhook URL"
          value={secrets?.webhookUrl}
          hint="Paste this into the form plugin. The API key is embedded in it, so it is as sensitive as the key itself."
        />

        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="Endpoint">
            <span className="break-all font-mono text-xs">{endpoint}</span>
          </Field>
          <Field label="Method">POST</Field>
          <Field label="Accepts">application/json and form-encoded</Field>
          <Field label="Rate limit">60 submissions per minute, per key</Field>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Field mapping</h3>
        <p className="mb-3 text-sm text-slate-600">
          Contact Form 7 field names are whatever the site author typed, so these conventional names are matched
          automatically. An explicit top-level <code className="font-mono text-xs">fullName</code>,{' '}
          <code className="font-mono text-xs">email</code> or <code className="font-mono text-xs">phone</code>{' '}
          always wins. Anything unmatched is kept on the lead as a custom field rather than dropped.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-2 pr-4">Lead column</th>
                <th className="py-2">Recognised field names</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MAPPING.map((row) => (
                <tr key={row.column}>
                  <td className="py-2 pr-4 font-mono text-xs text-slate-900">{row.column}</td>
                  <td className="py-2 font-mono text-xs text-slate-600">{row.keys}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Example submission</h3>
        <p className="mb-3 text-sm text-slate-600">
          Plugin internals (<code className="font-mono text-xs">_wpcf7*</code>, honeypots, Popup Maker keys) are
          stripped automatically, so there is no need to filter them on the WordPress side.
        </p>
        <CodeBlock>
{`{
  "your-name": "Jane Doe",
  "your-email": "jane@example.com",
  "your-phone": "555 0100",
  "budget": "40-60L",
  "preferred-locality": "Indiranagar",
  "page-url": "https://client-site.com/contact"
}`}
        </CodeBlock>
        <p className="mt-3 text-sm text-slate-600">
          That lands as a lead named Jane Doe with <span className="font-mono text-xs">budget</span> and{' '}
          <span className="font-mono text-xs">preferred-locality</span> kept as custom fields.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Testing it</h3>
        <p className="mb-3 text-sm text-slate-600">
          Opening the webhook URL in a browser returns a 405 with a hint rather than a 404 — that confirms the URL
          is reachable, but only a POST creates a lead. Every attempt, successful or not, is listed under
          Integrations.
        </p>
        <CodeBlock>
{`curl -X POST "${secrets?.webhookUrl || '<webhook-url>'}" \
  -H "Content-Type: application/json" \
  -d '{"your-name":"Test Lead","your-email":"test@example.com"}'`}
        </CodeBlock>
      </section>
    </div>
  )
}
