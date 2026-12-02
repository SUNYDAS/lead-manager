import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import {
  useBulkDeleteLeads,
  useBulkUpdateStatus,
  useLeads,
  useLeadStats,
  useSetLeadStatus,
} from '../../hooks/useLeads'
import { useClients } from '../../hooks/useClients'
import { useAuth } from '../../context/AuthContext'
import { LeadFilters, emptyFilters, hasActiveFilters } from '../../components/leads/LeadFilters'
import { LeadTable } from '../../components/leads/LeadTable'
import { LeadStatStrip } from '../../components/leads/LeadStatStrip'
import { BulkActionBar } from '../../components/leads/BulkActionBar'
import { Pagination } from '../../components/ui/Pagination'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import * as leadsApi from '../../api/leads.api'

export function LeadsPage() {
  const { user } = useAuth()
  const isAdmin = user.role === 'AGENCY_ADMIN'

  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState({ ...emptyFilters, clientId: searchParams.get('clientId') || '' })
  const [exporting, setExporting] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [error, setError] = useState('')

  const { data: clients } = useClients({ enabled: isAdmin })
  const { data, isLoading } = useLeads(filters)
  const { data: stats, isLoading: statsLoading } = useLeadStats(filters)

  const setStatus = useSetLeadStatus()
  const bulkStatus = useBulkUpdateStatus()
  const bulkDelete = useBulkDeleteLeads()

  const leads = useMemo(() => data?.leads ?? [], [data])
  const total = data?.total ?? 0
  const filtered = hasActiveFilters(filters)

  const headerDescription = filtered
    ? `${total} lead${total === 1 ? '' : 's'} matching the current filters`
    : 'Every lead your forms have sent in, newest first'

  // A selection that survived a filter or page change would act on rows the
  // user can no longer see, so it is pruned to what is actually on screen.
  useEffect(() => {
    setSelectedIds((current) => {
      if (current.size === 0) return current
      const visible = new Set(leads.map((l) => l._id))
      const next = new Set([...current].filter((id) => visible.has(id)))
      return next.size === current.size ? current : next
    })
  }, [leads])

  function updateFilters(next) {
    setFilters({ ...next, page: 1 })
  }

  function handleSortChange(sortBy, sortDir) {
    setFilters((f) => ({ ...f, sortBy, sortDir }))
  }

  function handlePageChange(page) {
    setFilters((f) => ({ ...f, page }))
  }

  function toggleSelect(id) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    setSelectedIds((current) =>
      current.size === leads.length ? new Set() : new Set(leads.map((l) => l._id))
    )
  }

  async function handleStatusChange(id, status) {
    setError('')
    try {
      await setStatus.mutateAsync({ id, status })
    } catch (err) {
      setError(err.body?.error || 'Could not update that lead')
    }
  }

  async function handleBulkStatus(status) {
    setError('')
    try {
      await bulkStatus.mutateAsync({ ids: [...selectedIds], status })
      setSelectedIds(new Set())
    } catch (err) {
      setError(err.body?.error || 'Could not update those leads')
    }
  }

  async function handleBulkDelete() {
    setError('')
    try {
      await bulkDelete.mutateAsync([...selectedIds])
      setSelectedIds(new Set())
    } catch (err) {
      setError(err.body?.error || 'Could not delete those leads')
    }
  }

  async function handleExport(onlySelected) {
    setExporting(true)
    try {
      await leadsApi.exportLeadsCsv(filters, onlySelected ? [...selectedIds] : undefined)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Leads" description={headerDescription} />

      <LeadStatStrip stats={stats} isLoading={statsLoading} />

      <LeadFilters
        filters={filters}
        onChange={updateFilters}
        clients={isAdmin ? clients : undefined}
        actions={
          <Button
            variant="secondary"
            onClick={() => handleExport(false)}
            disabled={exporting || total === 0}
            title={`Downloads the ${total} lead${total === 1 ? '' : 's'} currently shown`}
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting…' : filtered ? `Export ${total}` : 'Export CSV'}
          </Button>
        }
      />

      <BulkActionBar
        count={selectedIds.size}
        busy={bulkStatus.isPending || bulkDelete.isPending}
        onClear={() => setSelectedIds(new Set())}
        onSetStatus={handleBulkStatus}
        onExport={() => handleExport(true)}
        onDelete={handleBulkDelete}
      />

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <LeadTable
        leads={leads}
        isLoading={isLoading}
        showClient={isAdmin && !filters.clientId}
        sortBy={filters.sortBy}
        sortDir={filters.sortDir}
        onSortChange={handleSortChange}
        hasActiveFilters={filtered}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAll}
        onStatusChange={handleStatusChange}
        savingId={setStatus.isPending ? setStatus.variables?.id : null}
      />

      <Pagination
        page={data?.page ?? 1}
        pages={data?.pages ?? 1}
        total={total}
        limit={data?.limit ?? 25}
        onPageChange={handlePageChange}
      />
    </div>
  )
}
