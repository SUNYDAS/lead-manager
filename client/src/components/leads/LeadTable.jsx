import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, Inbox } from 'lucide-react'
import { InlineStatusSelect } from './InlineStatusSelect'
import { ContactActions } from './ContactActions'
import { formatExactDateTime, isHttpUrl, pageLabel, smartTime } from '../../lib/format'

const COLUMNS = [
  { key: 'fullName', label: 'Name', sortable: true, width: 'w-[20%]' },
  { key: 'client', label: 'Client', sortable: false, width: 'w-[14%]' },
  { key: 'contact', label: 'Contact', sortable: false, width: 'w-[28%]' },
  { key: 'formName', label: 'Source', sortable: false, width: 'w-[14%]' },
  { key: 'status', label: 'Status', sortable: true, width: 'w-[12%]' },
  { key: 'createdAt', label: 'Received', sortable: true, width: 'w-[12%]' },
]

function SortIcon({ active, dir }) {
  if (!active) return null
  return dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
}

export function LeadTable({
  leads,
  isLoading,
  showClient,
  sortBy,
  sortDir,
  onSortChange,
  hasActiveFilters,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onStatusChange,
  savingId,
}) {
  const navigate = useNavigate()
  const visibleColumns = COLUMNS.filter((c) => c.key !== 'client' || showClient)
  const colSpan = visibleColumns.length + 1

  const allSelected = leads.length > 0 && leads.every((l) => selectedIds.has(l._id))
  const someSelected = leads.some((l) => selectedIds.has(l._id))

  function handleSort(col) {
    if (!col.sortable) return
    if (sortBy === col.key) {
      onSortChange(col.key, sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      onSortChange(col.key, 'asc')
    }
  }

  function openLead(id) {
    navigate(`/leads/${id}`, { state: { leadIds: leads.map((l) => l._id) } })
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-200 text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="w-10 px-4 py-3">
              <input
                type="checkbox"
                aria-label="Select all leads on this page"
                checked={allSelected}
                ref={(el) => {
                  // Partial selection reads as indeterminate rather than
                  // unchecked, so the header doesn't lie about what's selected.
                  if (el) el.indeterminate = someSelected && !allSelected
                }}
                onChange={onToggleSelectAll}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-indigo-600"
              />
            </th>
            {visibleColumns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 ${col.width} ${col.sortable ? 'cursor-pointer select-none hover:text-slate-700' : ''}`}
                onClick={() => handleSort(col)}
              >
                <span className="inline-flex items-center gap-1">
                  {col.label}
                  <SortIcon active={sortBy === col.key} dir={sortDir} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {isLoading && (
            <tr>
              <td colSpan={colSpan} className="px-4 py-6 text-center text-slate-400">
                Loading…
              </td>
            </tr>
          )}
          {!isLoading && leads?.length === 0 && (
            <tr>
              <td colSpan={colSpan} className="px-4 py-14 text-center">
                <Inbox className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                <p className="text-slate-500">
                  {hasActiveFilters ? 'No leads match these filters' : 'No leads yet'}
                </p>
                {!hasActiveFilters && (
                  <p className="mt-1 text-xs text-slate-400">
                    Leads will show up here as soon as your forms start sending them in.
                  </p>
                )}
              </td>
            </tr>
          )}
          {leads?.map((lead) => {
            const unread = lead.status === 'Pending'
            const selected = selectedIds.has(lead._id)

            return (
              <tr
                key={lead._id}
                onClick={() => openLead(lead._id)}
                className={`group cursor-pointer ${
                  selected ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                }`}
              >
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${lead.fullName || 'lead'}`}
                    checked={selected}
                    onChange={() => onToggleSelect(lead._id)}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-indigo-600"
                  />
                </td>

                <td className={`px-4 py-3 text-slate-900 ${unread ? 'font-semibold' : 'font-normal'}`}>
                  <span className="inline-flex items-center gap-2">
                    {lead.fullName || '—'}
                    {lead.duplicateCount > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          lead.isRepeat
                            ? 'bg-amber-50 text-amber-700 ring-amber-200'
                            : 'bg-slate-100 text-slate-500 ring-slate-200'
                        }`}
                        title={
                          lead.isRepeat
                            ? 'This person already submitted earlier — the first one is the original'
                            : 'This person submitted again later'
                        }
                      >
                        <Copy className="h-3 w-3" />
                        {lead.isRepeat ? 'repeat' : `+${lead.duplicateCount}`}
                      </span>
                    )}
                  </span>
                </td>

                {showClient && <td className="px-4 py-3 text-slate-500">{lead.clientId?.name || '—'}</td>}

                <td className="px-4 py-3 text-slate-500" onClick={(e) => e.stopPropagation()}>
                  <ContactActions lead={lead} />
                </td>

                <td className="px-4 py-3 text-slate-500">
                  <div>{lead.formName || '—'}</div>
                  {isHttpUrl(lead.sourceUrl) && (
                    <a
                      href={lead.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={lead.sourceUrl}
                      onClick={(e) => e.stopPropagation()}
                      className="block max-w-[16rem] truncate text-xs text-indigo-600 hover:underline"
                    >
                      {pageLabel(lead.sourceUrl)}
                    </a>
                  )}
                </td>

                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <InlineStatusSelect
                    lead={lead}
                    saving={savingId === lead._id}
                    onChange={(status) => onStatusChange(lead._id, status)}
                  />
                </td>

                <td
                  className="whitespace-nowrap px-4 py-3 text-slate-500"
                  title={formatExactDateTime(lead.createdAt)}
                >
                  {smartTime(lead.createdAt)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
