import { AlertTriangle, Mail, MessageCircle, Phone } from 'lucide-react'
import { CopyButton } from '../ui/CopyButton'
import { displayPhone, whatsappHref } from '../../lib/format'

// Both lines always render, with a dash where there is nothing — a missing
// phone used to make the whole row shorter than its neighbours.
//
// Copy buttons appear on hover (and on keyboard focus, so they stay reachable
// without a mouse). One per row visible at a time instead of two per row on
// every row is the difference between a table and a wall of icons.
const revealOnHover =
  'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100'

export function ContactActions({ lead }) {
  const wa = whatsappHref(lead)
  const invalidPhone = Boolean(lead.phone) && !lead.phoneValid

  return (
    <div className="flex flex-col gap-1">
      <span className="inline-flex h-5 items-center gap-1.5">
        {lead.email ? (
          <>
            <a
              href={`mailto:${lead.email}`}
              className="inline-flex items-center gap-1 truncate hover:text-indigo-600"
            >
              <Mail className="h-3 w-3 shrink-0" />
              {lead.email}
            </a>
            <CopyButton value={lead.email} className={revealOnHover} />
          </>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </span>

      <span className="inline-flex h-5 items-center gap-1.5">
        {lead.phone ? (
          <>
            {/* tel: wants the canonical number, not the spaced display form. */}
            <a
              href={`tel:${lead.phoneE164 || lead.phone}`}
              className="inline-flex items-center gap-1 whitespace-nowrap hover:text-indigo-600"
            >
              <Phone className="h-3 w-3 shrink-0" />
              {displayPhone(lead)}
            </a>

            {invalidPhone && (
              <AlertTriangle
                className="h-3 w-3 shrink-0 text-amber-500"
                aria-label="This number could not be validated"
              />
            )}

            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                title="Message on WhatsApp"
                aria-label="Message on WhatsApp"
                className="inline-flex shrink-0 items-center text-emerald-600 hover:text-emerald-700"
              >
                <MessageCircle className="h-3 w-3" />
              </a>
            )}

            <CopyButton value={lead.phoneE164 || lead.phone} className={revealOnHover} />
          </>
        ) : (
          <span className="text-slate-300">—</span>
        )}
      </span>
    </div>
  )
}
