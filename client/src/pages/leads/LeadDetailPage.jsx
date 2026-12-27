import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Calendar, Check, Mail, MessageCircle, Phone } from 'lucide-react'
import { useActivities, useAddNote, useLead, useUpdateFollowUp, useUpdateLeadStatus } from '../../hooks/useLeads'
import { StatusPicker } from '../../components/leads/StatusPicker'
import { DuplicatePanel } from '../../components/leads/DuplicatePanel'
import { Textarea } from '../../components/ui/Textarea'
import { Button } from '../../components/ui/Button'
import { CopyButton } from '../../components/ui/CopyButton'
import { displayPhone, formatExactDateTime, isHttpUrl, relativeTime, whatsappHref } from '../../lib/format'
import { useSetBreadcrumb } from '../../context/BreadcrumbContext'

// The date and time inputs are separate fields, so the stored ISO timestamp is
// split into the two local-time strings they each expect.
const pad = (n) => String(n).padStart(2, '0')

function toDateParts(iso) {
  if (!iso) return { date: '', time: '' }
  const d = new Date(iso)
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

// A date with no time yet is treated as 9am rather than midnight — an empty
// time field means "that day", and midnight would read as already overdue.
const DEFAULT_TIME = '09:00'

function partsToIso(date, time) {
  if (!date) return null
  const parsed = new Date(`${date}T${time || DEFAULT_TIME}`)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

// A follow_up activity carries a raw ISO timestamp (or '' when cleared) so it
// can be rendered in the reader's timezone rather than the server's.
function describeActivity(activity) {
  if (activity.type === 'status_change') return `Status changed ${activity.body}`
  if (activity.type === 'follow_up') {
    return activity.body ? `Follow-up set for ${formatExactDateTime(activity.body)}` : 'Follow-up cleared'
  }
  return activity.body
}

export function LeadDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: lead, isLoading } = useLead(id)
  useSetBreadcrumb(lead?.fullName || lead?.email || null)
  const { data: activities } = useActivities(id)
  const updateStatus = useUpdateLeadStatus(id)
  const updateFollowUp = useUpdateFollowUp(id)
  const addNote = useAddNote(id)
  const [note, setNote] = useState('')
  const [statusSaved, setStatusSaved] = useState(false)
  const [followUpSaved, setFollowUpSaved] = useState(false)
  const [followUp, setFollowUp] = useState({ date: '', time: '' })
  const saveTimer = useRef(null)

  const leadIds = location.state?.leadIds ?? []
  const currentIndex = leadIds.indexOf(id)
  const prevId = currentIndex > 0 ? leadIds[currentIndex - 1] : null
  const nextId = currentIndex >= 0 && currentIndex < leadIds.length - 1 ? leadIds[currentIndex + 1] : null

  function goTo(targetId) {
    if (!targetId) return
    navigate(`/leads/${targetId}`, { state: { leadIds } })
  }

  useEffect(() => {
    function handleKeydown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'j') goTo(nextId)
      if (e.key === 'k') goTo(prevId)
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [nextId, prevId])

  // Seed the two inputs from the lead, and re-seed when navigating between
  // leads with j/k without the component unmounting.
  useEffect(() => {
    setFollowUp(toDateParts(lead?.followUpDate))
  }, [lead?.followUpDate, id])

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  if (isLoading || !lead) {
    return <div className="text-slate-400">Loading…</div>
  }

  const whatsapp = whatsappHref(lead)

  function handleStatusChange(status) {
    updateStatus.mutate(status, {
      onSuccess: () => {
        setStatusSaved(true)
        setTimeout(() => setStatusSaved(false), 2000)
      },
    })
  }

  // Filling in the date and then the time is two edits but one intent, so the
  // save is debounced — otherwise each half would post its own activity entry.
  function handleFollowUpChange(field, value) {
    const next = { ...followUp, [field]: value }
    setFollowUp(next)

    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      updateFollowUp.mutate(partsToIso(next.date, next.time), {
        onSuccess: () => {
          setFollowUpSaved(true)
          setTimeout(() => setFollowUpSaved(false), 2000)
        },
      })
    }, 700)
  }

  async function handleAddNote(e) {
    e.preventDefault()
    if (!note.trim()) return
    await addNote.mutateAsync(note.trim())
    setNote('')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/leads" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" />
          Back to leads
        </Link>

        {leadIds.length > 0 && (
          <div className="flex items-center gap-1 text-sm text-slate-500">
            <button
              onClick={() => goTo(prevId)}
              disabled={!prevId}
              className="rounded-lg border border-slate-200 p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
              title="Previous lead (k)"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => goTo(nextId)}
              disabled={!nextId}
              className="rounded-lg border border-slate-200 p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
              title="Next lead (j)"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <DuplicatePanel lead={lead} />

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{lead.fullName || 'Unnamed lead'}</h2>
            <p className="text-sm text-slate-500">
              {lead.clientId?.name ? `${lead.clientId.name} · ` : ''}
              {lead.formName || 'Unknown source'} · {relativeTime(lead.createdAt)}
            </p>
          </div>
          <StatusPicker
            status={lead.status}
            onChange={handleStatusChange}
            saving={updateStatus.isPending}
            justSaved={statusSaved}
          />
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="text-sm">
            <div className="text-slate-400">Email</div>
            <div className="flex items-center gap-1.5 text-slate-800">
              {lead.email || '—'}
              {lead.email && <CopyButton value={lead.email} />}
            </div>
          </div>
          <div className="text-sm">
            <div className="text-slate-400">Phone</div>
            <div className="flex items-center gap-1.5 text-slate-800">
              {lead.phone ? displayPhone(lead) : '—'}
              {lead.phone && <CopyButton value={lead.phoneE164 || lead.phone} />}
              {lead.phone && !lead.phoneValid && (
                <span
                  className="text-xs font-medium text-amber-600"
                  title="This number could not be validated — it may be mistyped"
                >
                  check
                </span>
              )}
            </div>
          </div>
          <div className="text-sm sm:col-span-2">
            <div className="text-slate-400">Source page</div>
            <div className="flex min-w-0 items-center gap-1.5 text-slate-800">
              {!lead.sourceUrl ? (
                '—'
              ) : !isHttpUrl(lead.sourceUrl) ? (
                <span className="truncate">{lead.sourceUrl}</span>
              ) : (
                <>
                  <a
                    href={lead.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-indigo-600 hover:underline"
                  >
                    {lead.sourceUrl}
                  </a>
                  <CopyButton value={lead.sourceUrl} />
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2 border-y border-slate-100 py-3">
          {lead.phone && (
            <a href={`tel:${lead.phoneE164 || lead.phone}`}>
              <Button variant="secondary">
                <Phone className="h-4 w-4" />
                Call
              </Button>
            </a>
          )}
          {lead.email && (
            <a href={`mailto:${lead.email}`}>
              <Button variant="secondary">
                <Mail className="h-4 w-4" />
                Email
              </Button>
            </a>
          )}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <Button variant="secondary">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Button>
            </a>
          )}
        </div>

        <div className="max-w-sm">
          <div className="mb-1 flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Calendar className="h-3.5 w-3.5" />
            Follow-up
            {followUpSaved && <Check className="h-4 w-4 text-emerald-600" />}
          </div>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <label htmlFor="follow-up-date" className="mb-1 block text-xs text-slate-400">
                Date
              </label>
              <input
                id="follow-up-date"
                type="date"
                value={followUp.date}
                onChange={(e) => handleFollowUpChange('date', e.target.value)}
                disabled={updateFollowUp.isPending}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="w-32">
              <label htmlFor="follow-up-time" className="mb-1 block text-xs text-slate-400">
                Time
              </label>
              <input
                id="follow-up-time"
                type="time"
                value={followUp.time}
                onChange={(e) => handleFollowUpChange('time', e.target.value)}
                disabled={updateFollowUp.isPending || !followUp.date}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {followUp.date
              ? `Defaults to ${DEFAULT_TIME} if no time is set. Clear the date to remove the follow-up.`
              : 'Pick a date to set a follow-up.'}
          </p>
        </div>

        {lead.customFields && Object.keys(lead.customFields).length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="mb-2 text-sm font-medium text-slate-700">Additional fields</div>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(lead.customFields).map(([key, value]) => (
                <div key={key} className="text-sm">
                  <dt className="text-slate-400">{key}</dt>
                  <dd className="text-slate-800">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Activity</h3>

        <form onSubmit={handleAddNote} className="mb-4">
          <Textarea
            placeholder="Add a note…"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mb-2"
          />
          <Button type="submit" disabled={addNote.isPending || !note.trim()}>
            Add note
          </Button>
        </form>

        <ul className="space-y-3">
          {activities?.map((activity) => (
            <li key={activity._id} className="border-l-2 border-slate-200 pl-3 text-sm">
              <div className="text-slate-800">{describeActivity(activity)}</div>
              <div className="text-xs text-slate-400">
                {activity.userId?.fullName || activity.userId?.email || 'Someone'} ·{' '}
                {formatExactDateTime(activity.createdAt)}
              </div>
            </li>
          ))}
          {activities?.length === 0 && <li className="text-sm text-slate-400">No activity yet</li>}
        </ul>
      </div>
    </div>
  )
}
