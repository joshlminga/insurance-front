import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatCompactAmount, type ClaimsDashboard } from '@/utils/claims'
import type { ReactNode } from 'react'

/**
 * Tiny bar chart (the grey bars on the cards). One bar per week, the newest bar is highlighted.
 * `values` are plain numbers; heights are scaled against the biggest one.
 */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  return (
    <div className="mt-4 flex h-10 items-end gap-1" aria-hidden>
      {values.map((value, index) => {
        const isLast = index === values.length - 1
        // Every bar gets at least a 12% sliver so weeks with zero still show up.
        const height = Math.max(12, Math.round((value / max) * 100))
        return (
          <div
            key={index}
            style={{ height: `${height}%` }}
            className={cn('flex-1 rounded-sm', isLast ? 'bg-[#C20C0C]' : 'bg-muted')}
          />
        )
      })}
    </div>
  )
}

/** A white card with a small label, a pill on the right, a big number and a caption. `tone="danger"` paints it red. */
function KpiCard({
  label,
  pill,
  value,
  caption,
  tone = 'default',
  children,
}: {
  label: string
  pill?: string
  value: ReactNode
  caption: ReactNode
  tone?: 'default' | 'danger'
  children?: ReactNode
}) {
  const danger = tone === 'danger'
  return (
    <div
      className={cn(
        'rounded-2xl border p-5 shadow-sm',
        danger ? 'border-[#B91C1C] bg-[#B91C1C] text-white' : 'border-border/50 bg-card',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'text-[10px] font-semibold uppercase tracking-widest',
            danger ? 'text-white/70' : 'text-muted-foreground',
          )}
        >
          {label}
        </p>
        {pill && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-semibold',
              danger ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
            )}
          >
            {pill}
          </span>
        )}
      </div>
      <p className="mt-3 text-4xl font-bold tracking-tight">{value}</p>
      <p className={cn('mt-1 text-sm', danger ? 'text-white/80' : 'text-muted-foreground')}>{caption}</p>
      {children}
    </div>
  )
}

/** Four headline numbers. Pass `data = null` while loading to get skeletons. */
export function DashboardKpis({ data }: { data: ClaimsDashboard | null }) {
  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-44 rounded-2xl" />
        ))}
      </div>
    )
  }

  const { openClaims, exposure, overdue, settlement, weekly, currency } = data
  const averageDays = settlement.averageDays
  const targetDays = settlement.targetDays
  // How far along the "target" bar we are, capped at 100%.
  const settleProgress = averageDays != null && targetDays ? Math.min(100, (averageDays / targetDays) * 100) : 0
  const daysOffTarget = averageDays != null && targetDays != null ? averageDays - targetDays : null

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Open claims"
        pill={`+${openClaims.newThisWeek} this week`}
        value={openClaims.count}
        caption={`Across ${openClaims.insurers} ${openClaims.insurers === 1 ? 'insurer' : 'insurers'}`}
      >
        <Sparkline values={weekly.map((week) => week.count)} />
      </KpiCard>

      <KpiCard
        label="Estimated exposure"
        pill={currency}
        value={formatCompactAmount(exposure.amount)}
        caption={
          exposure.largest
            ? `Largest: ${exposure.largest.registration ?? exposure.largest.claimNumber} · ${formatCompactAmount(exposure.largest.amount)}`
            : 'No claimed amounts yet'
        }
      >
        <Sparkline values={weekly.map((week) => week.amount)} />
      </KpiCard>

      <KpiCard
        tone="danger"
        label="Overdue / at risk"
        pill={overdue.pastSla + overdue.dueSoon > 0 ? 'Action' : undefined}
        value={overdue.pastSla + overdue.dueSoon}
        caption={`${overdue.pastSla} past SLA · ${overdue.dueSoon} due in ${overdue.dueSoonDays * 24}h`}
      />

      <KpiCard
        label="Avg. days to settle"
        pill={
          daysOffTarget == null
            ? undefined
            : `${daysOffTarget > 0 ? '+' : ''}${daysOffTarget.toFixed(1)} days`
        }
        value={averageDays ?? '—'}
        caption={targetDays != null ? `Target: ${targetDays} days` : 'No settled claims yet'}
      >
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-[#0d1220]" style={{ width: `${settleProgress}%` }} />
        </div>
      </KpiCard>
    </div>
  )
}
