import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { BypassOrgLocationPicker, EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizeClaimTypes,
  normalizeClaimsListSummary,
  normalizeDashboardClaimRow,
  normalizeHandlers,
  readPaginated,
  type ClaimQuickView,
  type DashboardClaimRow,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { keepPreviousData } from '@tanstack/react-query'
import { Building2, FileSearch, LayoutDashboard, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClaimSurface, claimsPageClass } from '../claim-ui'
import { CLAIMS_ORG_STORAGE_KEY } from '../claims-org'
import { ListCards } from './list-cards'
import { ListFilterBar } from './list-filter-bar'
import {
  DEFAULT_FILTERS,
  PAGE_SIZE,
  activeQuickView,
  readFilters,
  toApiParams,
  writeFilters,
  type ListFilters,
} from './list-filters'
import { ListHero } from './list-hero'
import { ListPagination } from './list-pagination'
import { ListQuickViews } from './list-quick-views'
import { ListStageStepper } from './list-stage-stepper'
import { ListTable } from './list-table'

/**
 * All claims.
 *
 * The filters live in the page URL (see list-filters.ts), so this page has no filter state of its own:
 * it reads the URL, asks the API, and draws the pieces. Changing a filter just rewrites the URL.
 *
 * One API call (GET claims?summary=1&...) returns both the rows and the summary numbers
 * (hero, quick-view counts, stage counts, insurer list). Loss types and handlers come from two small calls.
 */
export function ClaimsListPage() {
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(CLAIMS_ORG_STORAGE_KEY)

  // useSearchParams = read and write the ?a=1&b=2 part of the URL.
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)

  /** Apply some changes on top of the current filters. Any change except paging goes back to page 1. */
  const update = (changes: Partial<ListFilters>) => {
    setSearchParams(writeFilters({ ...filters, page: 1, ...changes }), { replace: 'q' in changes })
  }
  const clearFilters = () => {
    setSearchParams(writeFilters({ ...DEFAULT_FILTERS, view: filters.view, sort: filters.sort }))
  }

  const requestConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const apiParams = toApiParams(filters)

  const claimsQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.claims,
    queryKey: ['claims/list', apiParams, selectedLocationId || null],
    params: apiParams,
    config: requestConfig,
    // Keep showing the old page while the next one loads, so the screen does not flash.
    queryOptions: { enabled: canFetch, placeholderData: keepPreviousData },
  })
  const typesQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.types,
    queryKey: ['claims/types', selectedLocationId || null],
    config: requestConfig,
    queryOptions: { enabled: canFetch },
  })
  const handlersQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.handlers,
    queryKey: ['claims/handlers', selectedLocationId || null],
    config: requestConfig,
    queryOptions: { enabled: canFetch },
  })

  const summary = normalizeClaimsListSummary(claimsQuery.data)
  const { rows, pagination } = readPaginated<unknown>(claimsQuery.data, ['claims'])
  const claims = rows
    .map((row) => normalizeDashboardClaimRow(row))
    .filter((row): row is DashboardClaimRow => row != null)

  const total = pagination.total ?? claims.length
  const stage = summary?.stages.find((item) => item.key === filters.stage)

  const onQuickView = (view: ClaimQuickView) => {
    // "All open" = clear the quick view and show every open claim again.
    if (view === 'all_open') {
      update({ quick: '', status: 'open' })
    } else {
      update({ quick: filters.quick === view ? '' : view })
    }
  }

  // "Docs pending" -> "Docs <red>pending</red>" like the mock.
  const heading = stage?.label ?? (filters.status === 'open' ? 'Open claims' : 'Claims')
  const headingWords = heading.split(' ')
  const headingLast = headingWords.pop()

  return (
    <div className={claimsPageClass}>
      <title>All claims - Admin</title>

      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1">
        <p className="text-sm text-muted-foreground">
          Dashboard / Claims / <span className="font-semibold text-foreground">All claims</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link to={EROUTES.CLAIMS}>
              <LayoutDashboard className="size-4" />
              Dashboard
            </Link>
          </Button>
          <Button asChild className="rounded-full bg-[#C20C0C] hover:bg-[#C20C0C]/90">
            <Link to={EROUTES.CLAIMS_REGISTER}>
              <Plus className="size-4" />
              New claim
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
            hint="Claims are scoped to the selected organization location."
          />
        </ClaimSurface>
      ) : null}

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above before loading claims."
        />
      ) : (
        <>
          <ListHero hero={summary?.hero ?? null} />

          <ListFilterBar
            filters={filters}
            onChange={update}
            onClear={clearFilters}
            claimTypes={normalizeClaimTypes(typesQuery.data).map((type) => ({ value: type.id, label: type.name }))}
            handlers={normalizeHandlers(handlersQuery.data).map((handler) => ({ value: handler.id, label: handler.name }))}
            insurers={(summary?.insurers ?? []).map((insurer) => ({ value: insurer.id, label: insurer.name }))}
          />

          <ListQuickViews
            counts={summary?.quickViews ?? null}
            active={activeQuickView(filters)}
            onSelect={onQuickView}
            sort={filters.sort}
            onSortChange={(sort) => update({ sort })}
          />

          <ListStageStepper
            stages={summary?.stages ?? null}
            selected={filters.stage}
            onSelect={(next) => update({ stage: next })}
          />

          <div className="flex items-baseline gap-2 px-1 pt-1">
            <h3 className="text-xl font-bold">
              {headingWords.join(' ')} <span className="text-[#C20C0C]">{headingLast}</span>
            </h3>
            <span className="text-sm text-muted-foreground">
              · {total} {total === 1 ? 'claim' : 'claims'}
            </span>
          </div>

          {claimsQuery.isError ? (
            <ClaimSurface padding="sm">
              <p className="text-sm text-red-600">{extractErrorMessage(claimsQuery.error)}</p>
            </ClaimSurface>
          ) : claimsQuery.isPending ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <Skeleton key={index} className="h-52 rounded-2xl" />
              ))}
            </div>
          ) : claims.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No claims match these filters"
              description="Try a different stage or clear the filters."
            />
          ) : filters.view === 'grid' ? (
            <ListCards claims={claims} />
          ) : (
            <ListTable claims={claims} />
          )}

          {!claimsQuery.isError && (
            <ListPagination
              page={pagination.current_page ?? filters.page}
              lastPage={pagination.last_page ?? 1}
              pageSize={PAGE_SIZE[filters.view]}
              total={total}
              shown={claims.length}
              scope={stage ? stage.label : filters.status === 'open' ? 'all open claims' : 'all claims'}
              onPage={(page) => update({ page })}
            />
          )}
        </>
      )}
    </div>
  )
}
