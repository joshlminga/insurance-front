import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  formatCompactAmount,
  formatKes,
  type DashboardClaimRow,
  type DashboardStage,
  type DashboardStageKey,
} from '@/utils/claims'
import { EROUTES, claimsDetailPath } from '@/utils/enums'
import { ArrowRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { STATUS_PILL, initials, shortDate } from '../list/list-filters'

export type DashboardSegment = 'all' | 'mine' | 'overdue'

const SEGMENTS: { value: DashboardSegment; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'mine', label: 'My queue' },
  { value: 'overdue', label: 'Overdue' },
]

/** The row of stage tiles. Click one to filter the table; click it again to clear. */
function StageTiles({
  stages,
  selected,
  onSelect,
}: {
  stages: DashboardStage[]
  selected: DashboardStageKey | null
  onSelect: (stage: DashboardStageKey | null) => void
}) {
  const biggest = Math.max(...stages.map((stage) => stage.count), 1)

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {stages.map((stage) => {
        const active = selected === stage.key
        return (
          <button
            key={stage.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? null : stage.key)}
            className={cn(
              'rounded-xl border p-4 text-left transition hover:border-[#C20C0C]/50',
              active ? 'border-[#C20C0C] bg-red-50/60' : 'border-border/60 bg-background',
            )}
          >
            <p
              className={cn(
                'text-[10px] font-semibold uppercase tracking-widest',
                active ? 'text-[#C20C0C]' : 'text-muted-foreground',
              )}
            >
              {stage.label}
            </p>
            <p className="mt-2 text-3xl font-bold">{stage.count}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {stage.overdue > 0 ? `${stage.overdue} overdue` : `KES ${formatCompactAmount(stage.amount)}`}
            </p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={cn('h-full rounded-full', active ? 'bg-[#C20C0C]' : 'bg-[#0d1220]')}
                style={{ width: `${(stage.count / biggest) * 100}%` }}
              />
            </div>
          </button>
        )
      })}
    </div>
  )
}

/**
 * "Claims pipeline" card: stage tiles on top, the matching claims table below.
 * It only shows things and reports clicks upward; the page owns the filter state.
 */
export function DashboardPipeline({
  stages,
  rows,
  total,
  isLoading,
  isError,
  stage,
  onStageChange,
  segment,
  onSegmentChange,
  filterLabel,
  onClearFilter,
}: {
  stages: DashboardStage[] | null
  rows: DashboardClaimRow[]
  total: number
  isLoading: boolean
  isError: boolean
  stage: DashboardStageKey | null
  onStageChange: (stage: DashboardStageKey | null) => void
  segment: DashboardSegment
  onSegmentChange: (segment: DashboardSegment) => void
  /** Text for the "Filtered by ..." chip (set when a Needs attention item was clicked). */
  filterLabel: string | null
  onClearFilter: () => void
}) {
  return (
    <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">
            Claims <span className="text-[#C20C0C]">pipeline</span>
          </h3>
          <p className="text-sm text-muted-foreground">Open claims by stage. Click a stage to filter.</p>
        </div>

        {/* Segmented control: three buttons where one is "on", like radio buttons */}
        <div className="inline-flex rounded-full bg-muted p-1" role="group" aria-label="Claim queue">
          {SEGMENTS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={segment === item.value}
              onClick={() => onSegmentChange(item.value)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition',
                segment === item.value ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {stages ? (
          <StageTiles stages={stages} selected={stage} onSelect={onStageChange} />
        ) : (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} className="h-28 rounded-xl" />
            ))}
          </div>
        )}
      </div>

      {filterLabel && (
        <button
          type="button"
          onClick={onClearFilter}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#C20C0C]"
        >
          Filtered: {filterLabel}
          <X className="size-3" />
        </button>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              <th className="pb-2 font-semibold">Claim</th>
              <th className="pb-2 font-semibold">Claimant</th>
              <th className="pb-2 font-semibold">Est. loss</th>
              <th className="pb-2 font-semibold">Status</th>
              <th className="pb-2 font-semibold">Handler</th>
              <th className="pb-2 font-semibold">Due</th>
              <th className="pb-2" />
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              [0, 1, 2, 3, 4].map((index) => (
                <tr key={index} className="border-t border-border/50">
                  <td colSpan={7} className="py-2">
                    <Skeleton className="h-9 w-full" />
                  </td>
                </tr>
              ))}

            {!isLoading && isError && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-red-600">
                  Could not load claims.
                </td>
              </tr>
            )}

            {!isLoading && !isError && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-muted-foreground">
                  No open claims match this view.
                </td>
              </tr>
            )}

            {!isLoading &&
              rows.map((row) => (
                <tr key={row.uuid} className="border-t border-border/50">
                  <td className="py-3 pr-3">
                    <Link to={claimsDetailPath(row.uuid)} className="font-semibold hover:underline">
                      {row.claim_number}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {[row.registration_number, row.claimType].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-medium">{row.claimant_name ?? '—'}</td>
                  <td className="py-3 pr-3 font-medium">{formatKes(row.estLoss, row.currency)}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                        STATUS_PILL[row.status] ?? 'border-border bg-muted/50 text-muted-foreground',
                      )}
                    >
                      {row.status_label}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    {row.handler_name ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="grid size-6 place-items-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
                          {initials(row.handler_name)}
                        </span>
                        {row.handler_name}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </td>
                  <td className={cn('py-3 pr-3', row.tat_badge === 'overdue' && 'font-semibold text-[#C20C0C]')}>
                    {shortDate(row.tat_due_date)}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      to={claimsDetailPath(row.uuid)}
                      aria-label={`Open ${row.claim_number}`}
                      className="inline-grid size-8 place-items-center rounded-full border border-border/70 hover:bg-muted"
                    >
                      <ArrowRight className="size-4" />
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <p className="text-muted-foreground">
          Showing {rows.length} of {total} open claims
        </p>
        <Link to={EROUTES.CLAIMS_LIST} className="font-semibold text-[#C20C0C] hover:underline">
          View all claims →
        </Link>
      </div>
    </section>
  )
}
