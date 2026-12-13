import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { BypassOrgLocationPicker, EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizeClaimHandlerSettings,
  normalizeClaimsDashboard,
  normalizeDashboardClaimRow,
  readPaginated,
  type DashboardAttention,
  type DashboardClaimRow,
  type DashboardStageKey,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { Building2, FileText, Plus, Settings } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ClaimSurface, claimsPageClass } from '../claim-ui'
import { CLAIMS_ORG_STORAGE_KEY } from '../claims-org'
import { DashboardHero } from './dashboard-hero'
import { DashboardKpis } from './dashboard-kpis'
import { DashboardPipeline, type DashboardSegment } from './dashboard-pipeline'
import { DashboardAttentionList, DashboardLossDonut } from './dashboard-side'

/** How many claims the dashboard table shows. The full list lives at /claims/list. */
const TABLE_ROWS = 5

/**
 * Claims > Motor landing page.
 *
 * Two API calls:
 *   1. GET claims/dashboard  -> every number, the pipeline, "needs attention" and the donut.
 *   2. GET claims            -> the few rows in the table, filtered by what the clerk clicked.
 *
 * The small components next to this file only draw things; this page owns the filter state.
 */
export function ClaimsDashboardPage() {
  const navigate = useNavigate()
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(CLAIMS_ORG_STORAGE_KEY)

  // Filter state. Changing any of these re-runs the table query below.
  const [stage, setStage] = useState<DashboardStageKey | null>(null)
  const [segment, setSegment] = useState<DashboardSegment>('all')
  // Set when a "Needs attention" item is clicked, e.g. { label: '3 claims past SLA', params: { tat: 'overdue' } }
  const [attentionFilter, setAttentionFilter] = useState<{ label: string; params: Record<string, string> } | null>(null)

  const requestConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined

  const dashboardQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.dashboard,
    queryKey: ['claims/dashboard', selectedLocationId || null],
    config: requestConfig,
    queryOptions: { enabled: canFetch },
  })
  const dashboard = normalizeClaimsDashboard(dashboardQuery.data)

  const handlerQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.claimHandler,
    queryKey: [CLAIMS_API.claimHandler, selectedLocationId || null],
    config: requestConfig,
    queryOptions: { enabled: canFetch },
  })
  const isBrokerSuite = normalizeClaimHandlerSettings(handlerQuery.data).handledBy === 'brokersuite360'

  // Query-string for GET claims. `undefined` values are left out of the URL by axios.
  const tableParams = {
    open: 1,
    sort: 'due',
    per_page: TABLE_ROWS,
    stage: stage ?? undefined,
    mine: segment === 'mine' ? 1 : undefined,
    tat: segment === 'overdue' ? 'overdue' : undefined,
    ...attentionFilter?.params,
  }
  const claimsQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.claims,
    queryKey: ['claims/dashboard-table', tableParams, selectedLocationId || null],
    params: tableParams,
    config: requestConfig,
    queryOptions: { enabled: canFetch },
  })
  const { rows, pagination } = readPaginated<unknown>(claimsQuery.data, ['claims'])
  const claims = rows
    .map((row) => normalizeDashboardClaimRow(row))
    .filter((row): row is DashboardClaimRow => row != null)

  const clearAttentionFilter = () => setAttentionFilter(null)

  const onStageChange = (next: DashboardStageKey | null) => {
    clearAttentionFilter()
    setStage(next)
  }

  const onSegmentChange = (next: DashboardSegment) => {
    clearAttentionFilter()
    setSegment(next)
  }

  // A "Needs attention" button either opens settings or filters the table to that problem.
  const onAttentionAction = (item: DashboardAttention) => {
    if (item.target === 'settings' || !item.filter) {
      navigate(EROUTES.CLAIMS_SETTINGS)
      return
    }
    setStage(null)
    setSegment('all')
    setAttentionFilter({ label: item.title, params: item.filter })
  }

  return (
    <div className={claimsPageClass}>
      <title>Motor claims - Admin</title>

      {/* Top bar: breadcrumb on the left, quick actions on the right */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1">
        <p className="text-sm text-muted-foreground">
          Dashboard / <span className="font-semibold text-foreground">Claims</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link to={EROUTES.CLAIMS_SETTINGS}>
              <Settings className="size-4" />
              Settings
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to={EROUTES.CLAIMS_LIST}>
              <FileText className="size-4" />
              View all claims
            </Link>
          </Button>
          <Button asChild className="rounded-full bg-[#C20C0C] hover:bg-[#C20C0C]/90">
            <Link to={EROUTES.CLAIMS_REGISTER}>
              <Plus className="size-4" />
              Log new claim
            </Link>
          </Button>
        </div>
      </div>

      {isBypass ? (
        <ClaimSurface padding="sm">
          <BypassOrgLocationPicker
            value={selectedLocationId}
            onChange={setLocationId}
            allowedLocationIds={allowedLocationIds}
            hint="The dashboard shows claims for the selected organization location."
          />
        </ClaimSurface>
      ) : null}

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above to see its claims."
        />
      ) : (
        <>
          <DashboardHero header={dashboard?.header ?? null} isBrokerSuite={isBrokerSuite} />

          {dashboardQuery.isError ? (
            <ClaimSurface padding="sm">
              <p className="text-sm text-red-600">{extractErrorMessage(dashboardQuery.error)}</p>
            </ClaimSurface>
          ) : (
            <>
              <DashboardKpis data={dashboard} />

              <div className="grid gap-4 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <DashboardPipeline
                    stages={dashboard?.pipeline ?? null}
                    rows={claims}
                    total={pagination.total ?? claims.length}
                    isLoading={claimsQuery.isLoading}
                    isError={claimsQuery.isError}
                    stage={stage}
                    onStageChange={onStageChange}
                    segment={segment}
                    onSegmentChange={onSegmentChange}
                    filterLabel={attentionFilter?.label ?? null}
                    onClearFilter={clearAttentionFilter}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <DashboardAttentionList items={dashboard?.attention ?? null} onAction={onAttentionAction} />
                  <DashboardLossDonut slices={dashboard?.byLossType ?? null} />
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
