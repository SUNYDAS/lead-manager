import { Building2, Plus } from 'lucide-react'
import { Button } from '../ui/Button'

export function EmptyClients({ onAddClient }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
        <Building2 className="h-6 w-6 text-indigo-600" />
      </span>

      <h3 className="text-base font-semibold text-slate-900">No clients yet</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        A client is one business whose forms send you leads. Adding one issues its integration key and webhook
        URL, which you paste into their site so submissions start arriving here.
      </p>

      <Button onClick={onAddClient} className="mx-auto mt-5">
        <Plus className="h-4 w-4" />
        Add your first client
      </Button>
    </div>
  )
}
