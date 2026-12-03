import { cn } from '@/lib/utils'
import { formatClaimDateTime, humanizeStatus, type ClaimHistoryItem } from '@/utils/claims'
import { History } from 'lucide-react'
import { ClaimSurface } from '../claim-ui'
import { handlerInitials } from '../new/register-helpers'

/** Oldest first, so the newest entry (the current status) ends up at the bottom. */
function oldestFirst(history: ClaimHistoryItem[]): ClaimHistoryItem[] {
  return [...history].sort((a, b) => new Date(a.at ?? 0).getTime() - new Date(b.at ?? 0).getTime())
}

/**
 * "Audit trail": every status change in order, the latest one marked as current,
 * then the next status the claim can move to (grey).
 */
export function ClaimTimeline({
  history,
  nextStatusLabel,
}: {
  history: ClaimHistoryItem[]
  /** First allowed next status, or null when the claim cannot move on. */
  nextStatusLabel: string | null
}) {
  const rows = oldestFirst(history)

  return (
    <ClaimSurface rounded="3xl" padding="md" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">
            Audit <span className="text-[#C20C0C]">trail</span>
          </h3>
          <p className="text-sm text-muted-foreground">Claim progression log.</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <History className="size-4" />
        </span>
      </div>

      {rows.length === 0 && <p className="text-sm text-muted-foreground">No status changes yet.</p>}

      <ol className="relative flex flex-col gap-5 border-l border-border/60 pl-5">
        {rows.map((item, index) => {
          const current = index === rows.length - 1
          return (
            <li key={item.id} className="relative">
              <span
                className={cn(
                  'absolute -left-[26px] top-1 size-3 rounded-full ring-4 ring-card',
                  current ? 'bg-card ring-offset-0 outline outline-2 outline-[#C20C0C]' : 'bg-[#0d1220]',
                )}
              />
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {current && <span className="mr-1 text-[#C20C0C]">Current ·</span>}
                {formatClaimDateTime(item.at)}
              </p>
              <p className="text-sm font-semibold">
                {item.fromStatus ? `${humanizeStatus(item.fromStatus)} → ` : ''}
                {humanizeStatus(item.toStatus)}
              </p>
              {item.reason && <p className="text-xs text-muted-foreground">{item.reason}</p>}
              {item.userName && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                  <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[9px] font-bold">
                    {handlerInitials(item.userName)}
                  </span>
                  {item.userName}
                </p>
              )}
            </li>
          )
        })}

        {nextStatusLabel && (
          <li className="relative">
            <span className="absolute -left-[26px] top-1 size-3 rounded-full bg-card outline outline-2 outline-border ring-4 ring-card" />
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Next</p>
            <p className="text-sm font-semibold text-muted-foreground">{nextStatusLabel}</p>
          </li>
        )}
      </ol>
    </ClaimSurface>
  )
}
