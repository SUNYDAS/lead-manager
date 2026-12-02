import { Check, Circle } from 'lucide-react'
import { useClientOnboarding } from '../../../hooks/useClients'
import { formatExactDateTime } from '../../../lib/format'

// Every step is derived from data rather than ticked by hand, so the checklist
// can't claim a client is connected when nothing has ever reached the webhook.
export function OnboardingChecklist({ clientId }) {
  const { data, isLoading } = useClientOnboarding(clientId)

  if (isLoading || !data) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-400">Loading onboarding…</p>
      </section>
    )
  }

  const pct = Math.round((data.completed / data.total) * 100)

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Onboarding</h3>
        <span className={`text-sm font-medium ${data.complete ? 'text-emerald-700' : 'text-slate-500'}`}>
          {data.complete ? 'Complete' : `${data.completed} of ${data.total}`}
        </span>
      </div>

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${data.complete ? 'bg-emerald-500' : 'bg-indigo-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <ol className="space-y-3">
        {data.steps.map((step) => (
          <li key={step.key} className="flex gap-3">
            {step.done ? (
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                <Check className="h-3 w-3 text-emerald-700" />
              </span>
            ) : (
              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
            )}

            <div className="min-w-0">
              <p className={`text-sm font-medium ${step.done ? 'text-slate-900' : 'text-slate-500'}`}>
                {step.label}
              </p>
              <p className="text-xs text-slate-400">
                {step.done
                  ? step.at
                    ? formatExactDateTime(step.at)
                    : step.description
                  : step.hint || step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
