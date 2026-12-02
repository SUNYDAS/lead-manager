import { Button } from './Button'
import { PageHeader } from './PageHeader'

// An honest stand-in for a section that is navigable but not built yet —
// better than a dead link that bounces back to the landing page, and it says
// plainly that nothing here works rather than implying a broken feature.
export function PlaceholderPage({ icon: Icon, title, description, planned = [], action }) {
  return (
    <div>
      <PageHeader title={title} description={description} />

      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <Icon className="h-6 w-6 text-slate-500" />
        </span>

        <h3 className="text-base font-semibold text-slate-900">Not built yet</h3>

        {planned.length > 0 && (
          <>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">This is where these will live:</p>
            <ul className="mx-auto mt-3 max-w-sm space-y-1 text-left text-sm text-slate-600">
              {planned.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-slate-300">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </>
        )}

        {action && (
          <Button variant="secondary" onClick={action.onClick} className="mx-auto mt-5">
            {action.label}
          </Button>
        )}
      </div>
    </div>
  )
}
