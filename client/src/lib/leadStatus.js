// The one place the lead vocabulary is defined on the client. Colours are
// fixed by the brief: Closed green, In Process orange, Pending red, Junk grey.
export const LEAD_STATUSES = ['Pending', 'In Process', 'Closed', 'Junk']

// Pending is what a lead is born as and means nobody has worked it yet, which
// is what makes the 24-hour staleness warning meaningful — so it can't be set
// by hand. The server enforces the same rule.
export const SETTABLE_STATUSES = LEAD_STATUSES.filter((s) => s !== 'Pending')

export const STALE_AFTER_MS = 24 * 60 * 60 * 1000

export const STATUS_STYLES = {
  Pending: 'bg-red-50 text-red-700 ring-red-200',
  'In Process': 'bg-orange-50 text-orange-700 ring-orange-200',
  Closed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Junk: 'bg-slate-100 text-slate-500 ring-slate-200',
}

// A lead nobody has touched in over a day. Only Pending can go stale — once
// someone has picked it up, elapsed time stops being a reproach.
export function isStale(lead) {
  if (!lead || lead.status !== 'Pending') return false
  return Date.now() - new Date(lead.createdAt).getTime() > STALE_AFTER_MS
}

export function hoursWaiting(lead) {
  return Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / (60 * 60 * 1000))
}
