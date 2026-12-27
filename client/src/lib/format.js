export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

const RELATIVE_UNITS = [
  { limit: 60, div: 1, unit: 'second' },
  { limit: 3600, div: 60, unit: 'minute' },
  { limit: 86400, div: 3600, unit: 'hour' },
  { limit: 604800, div: 86400, unit: 'day' },
  { limit: 2629800, div: 604800, unit: 'week' },
  { limit: 31557600, div: 2629800, unit: 'month' },
  { limit: Infinity, div: 31557600, unit: 'year' },
]

const rtf = typeof Intl !== 'undefined' ? new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }) : null

export function relativeTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  const diffSeconds = (Date.now() - date.getTime()) / 1000

  if (diffSeconds < 5) return 'just now'

  const isFuture = diffSeconds < 0
  const abs = Math.abs(diffSeconds)
  const bucket = RELATIVE_UNITS.find((u) => abs < u.limit) ?? RELATIVE_UNITS[RELATIVE_UNITS.length - 1]
  const value = Math.round(abs / bucket.div)

  if (!rtf) return date.toLocaleDateString()
  return rtf.format(isFuture ? value : -value, bucket.unit)
}

export function formatExactDateTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// The server normalizes every number with full libphonenumber metadata and
// sends the formatted form as phoneDisplay, so the browser never needs its own
// copy of that metadata. Pass the lead where you have it.
export function displayPhone(lead) {
  if (lead?.phoneDisplay) return lead.phoneDisplay
  return formatPhone(lead?.phone)
}

// WhatsApp's click-to-chat takes E.164 digits with no punctuation or leading +.
// Only offered for a number that parsed and can actually receive messages.
const WHATSAPP_TYPES = new Set(['MOBILE', 'FIXED_LINE_OR_MOBILE'])

export function whatsappHref(lead) {
  if (!lead?.phoneValid || !lead.phoneE164) return null
  if (lead.phoneType && !WHATSAPP_TYPES.has(lead.phoneType)) return null
  return `https://wa.me/${lead.phoneE164.replace(/D/g, '')}`
}

// Fallback grouping for numbers stored before normalization existed.
export function formatPhone(phone) {
  if (!phone) return ''
  const digits = phone.replace(/[^\d]/g, '')

  if (digits.length === 11 && digits.startsWith('1')) {
    const d = digits.slice(1)
    return `+1 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`
  }
  if (digits.length === 10) {
    return `+1 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
  }
  if (phone.startsWith('+')) {
    return phone.replace(/[^\d+]/g, '').replace(/^(\+\d{1,3})(\d{3})(\d{3})(\d+)$/, '$1 $2 $3 $4')
  }
  return phone
}

// "2 weeks ago" on every row tells nobody which lead is which. Relative time
// is genuinely useful only while it is still short — past a day, an exact
// stamp is what lets someone tell two rows apart at a glance.
export function smartTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  const elapsed = Date.now() - date.getTime()

  if (elapsed < 24 * 60 * 60 * 1000) return relativeTime(date)

  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Short label for a lead's source page: the path ("/free-website-audit/"), or
// the host for a homepage, so table cells stay readable. Falls back to the raw
// value if it isn't a parseable URL.
export function pageLabel(url) {
  if (!url) return ''
  try {
    const u = new URL(url)
    return u.pathname && u.pathname !== '/' ? decodeURIComponent(u.pathname) : u.host
  } catch {
    return url
  }
}

// sourceUrl arrives from the public webhook, so only http(s) values may become
// a link — a "javascript:" URL in an href would run in the admin's session.
export function isHttpUrl(url) {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}
