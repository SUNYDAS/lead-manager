import { Link } from 'react-router-dom'
import { useLeads } from '../../../hooks/useLeads'
import { StatusBadge } from '../../leads/StatusBadge'
import { isHttpUrl, pageLabel, relativeTime } from '../../../lib/format'

// A read-only window on the client's most recent leads. The full table, with
// filters, search and CSV export, already exists on the leads page — this links
// there rather than growing a second copy of it.
export function LeadsTab({ clientId }) {
  const { data, isLoading } = useLeads({ clientId, limit: 10 })
  const leads = data?.leads || []

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          Latest leads{data?.total != null && <span className="ml-1 text-slate-400">of {data.total}</span>}
        </h3>
        <Link
          to={`/leads?clientId=${clientId}`}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          View all →
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Form</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && leads.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No leads yet
                </td>
              </tr>
            )}
            {leads.map((lead) => (
              <tr key={lead._id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/leads/${lead._id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                    {lead.fullName || 'Unnamed lead'}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{lead.email || '—'}</td>
                <td className="px-4 py-3 text-slate-500">
                  <div>{lead.formName || '—'}</div>
                  {isHttpUrl(lead.sourceUrl) && (
                    <a
                      href={lead.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={lead.sourceUrl}
                      className="block max-w-[16rem] truncate text-xs text-indigo-600 hover:underline"
                    >
                      {pageLabel(lead.sourceUrl)}
                    </a>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={lead.status} lead={lead} />
                </td>
                <td className="px-4 py-3 text-slate-500">{relativeTime(lead.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
