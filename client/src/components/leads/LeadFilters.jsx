import { Search, X } from 'lucide-react'
import { Input } from '../ui/Input'
import { Dropdown } from '../ui/Dropdown'
import { LEAD_STATUSES as STATUSES } from '../../lib/leadStatus'

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const daysAgo = (days) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const startOfMonth = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString()
}

// Anchored to local midnight rather than a rolling 24 hours: "Today" and
// "This month" are calendar ideas, and a rolling window would quietly exclude
// this morning's leads once the clock passed them.
export const DATE_PRESETS = {
  all: { label: 'All time', dateFrom: '' },
  today: { label: 'Today', dateFrom: startOfToday },
  '7d': { label: 'Last 7 days', dateFrom: () => daysAgo(7) },
  '30d': { label: 'Last 30 days', dateFrom: () => daysAgo(30) },
  month: { label: 'This month', dateFrom: startOfMonth },
  custom: { label: 'Custom range' },
}

const DATE_OPTIONS = Object.entries(DATE_PRESETS).map(([value, { label }]) => ({ value, label }))
const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...STATUSES.map((s) => ({ value: s, label: s }))]

export const emptyFilters = {
  search: '',
  status: '',
  dateFrom: '',
  dateTo: '',
  clientId: '',
  datePreset: 'all',
  sortBy: 'createdAt',
  sortDir: 'desc',
  page: 1,
}

// Only the things a person chose — sort order and page aren't "filters".
export function activeFilterChips(filters, clients) {
  const chips = []

  if (filters.search) chips.push({ key: 'search', label: `“${filters.search}”` })
  if (filters.status) chips.push({ key: 'status', label: filters.status })
  if (filters.clientId) {
    const name = clients?.find((c) => c._id === filters.clientId)?.name
    chips.push({ key: 'clientId', label: name || 'Selected client' })
  }
  if (filters.datePreset && filters.datePreset !== 'all') {
    const preset = DATE_PRESETS[filters.datePreset]
    const label =
      filters.datePreset === 'custom'
        ? [filters.dateFrom, filters.dateTo].filter(Boolean).join(' → ') || 'Custom range'
        : preset?.label
    chips.push({ key: 'date', label })
  }

  return chips
}

export function hasActiveFilters(filters) {
  return activeFilterChips(filters).length > 0
}

export function LeadFilters({ filters, onChange, clients, actions }) {
  const chips = activeFilterChips(filters, clients)

  function set(key, value) {
    onChange({ ...filters, [key]: value })
  }

  function setPreset(preset) {
    if (preset === 'custom') {
      onChange({ ...filters, datePreset: preset })
      return
    }
    const { dateFrom } = DATE_PRESETS[preset]
    onChange({
      ...filters,
      datePreset: preset,
      dateFrom: typeof dateFrom === 'function' ? dateFrom() : dateFrom,
      dateTo: '',
    })
  }

  function clearChip(key) {
    if (key === 'date') {
      onChange({ ...filters, datePreset: 'all', dateFrom: '', dateTo: '' })
      return
    }
    set(key, '')
  }

  function clearAll() {
    onChange({ ...emptyFilters, sortBy: filters.sortBy, sortDir: filters.sortDir })
  }

  return (
    <div className="mb-4 space-y-3">
      {/* One toolbar row: search takes the slack, the controls stay their own
          width, and the page's actions sit at the far right. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search name, email, phone…"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
            className="pl-9"
          />
        </div>

        {clients && (
          <Dropdown
            width={220}
            value={filters.clientId}
            onChange={(value) => set('clientId', value)}
            placeholder="All clients"
            options={[
              { value: '', label: 'All clients' },
              ...clients.map((c) => ({ value: c._id, label: c.name })),
            ]}
          />
        )}

        <Dropdown
          width={170}
          value={filters.status}
          onChange={(value) => set('status', value)}
          placeholder="All statuses"
          options={STATUS_OPTIONS}
        />

        <Dropdown
          width={180}
          value={filters.datePreset || 'all'}
          onChange={setPreset}
          options={DATE_OPTIONS}
        />

        {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
      </div>

      {filters.datePreset === 'custom' && (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-500">From</label>
            <Input type="date" value={filters.dateFrom?.slice(0, 10) || ''} onChange={(e) => set('dateFrom', e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">To</label>
            <Input type="date" value={filters.dateTo?.slice(0, 10) || ''} onChange={(e) => set('dateTo', e.target.value)} />
          </div>
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Filtered by</span>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => clearChip(chip.key)}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-2.5 pr-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              {chip.label}
              <X className="h-3 w-3 text-slate-500" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
