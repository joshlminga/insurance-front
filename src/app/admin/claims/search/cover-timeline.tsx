import { cn } from '@/lib/utils'
import { buildCoverTimeline, type CoverState, type PolicySearchHit } from '@/utils/claims'
import { ClaimSurface } from '../claim-ui'
import { COVER_STATE_BAR, COVER_STATE_LABEL } from './cover-state'

const LEGEND: CoverState[] = ['active', 'upcoming', 'expired']

/**
 * Every cover on a month axis, one row each, with a red line for today.
 * Left and width are percentages, so the bars scale with the card.
 */
export function CoverTimeline({ hits }: { hits: PolicySearchHit[] }) {
  const timeline = buildCoverTimeline(hits)
  if (!timeline) return null

  return (
    <ClaimSurface className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Cover timeline</p>
        <ul className="flex items-center gap-3 text-xs text-muted-foreground">
          {LEGEND.map((state) => (
            <li key={state} className="inline-flex items-center gap-1.5">
              <span className={cn('size-2.5 rounded-sm', COVER_STATE_BAR[state])} />
              {COVER_STATE_LABEL[state]}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <div className="relative h-5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {timeline.months.map((month, index) => (
            <span key={`${month.label}-${index}`} className="absolute" style={{ left: `${month.leftPercent}%` }}>
              {month.label}
            </span>
          ))}
        </div>

        <div className="relative flex flex-col gap-2">
          {timeline.bars.map((bar) => (
            <div key={bar.certificateId} className="relative h-8 rounded-md bg-muted/50">
              <div
                className={cn(
                  'absolute inset-y-0 flex items-center overflow-hidden rounded-md px-2 text-xs font-semibold',
                  COVER_STATE_BAR[bar.state],
                )}
                style={{ left: `${bar.leftPercent}%`, width: `${bar.widthPercent}%` }}
                title={`${bar.label} · ${COVER_STATE_LABEL[bar.state]}`}
              >
                <span className="truncate">{bar.label}</span>
              </div>
            </div>
          ))}

          <div
            className="pointer-events-none absolute -top-5 bottom-0 w-px bg-[#C20C0C]"
            style={{ left: `${timeline.todayPercent}%` }}
          >
            <span className="absolute -top-0.5 left-1 rounded bg-[#C20C0C] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Today
            </span>
          </div>
        </div>
      </div>
    </ClaimSurface>
  )
}
