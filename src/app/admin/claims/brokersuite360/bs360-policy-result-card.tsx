import { cn } from '@/lib/utils'
import {
  coverStateOf,
  formatDayMonthYear,
  type PolicySearchHit,
} from '@/utils/claims'
import { COVER_STATE_LABEL, COVER_STATE_PILL } from '../search/cover-state'
import { ClaimSurface } from '../claim-ui'

/** Compact policy card for BrokerSuite360 search results (3 per row on large screens). */
export function BsPolicyResultCard({
  hit,
  active,
  onClick,
}: {
  hit: PolicySearchHit
  active?: boolean
  onClick: () => void
}) {
  const state = coverStateOf(hit)

  return (
    <button
      type="button"
      onClick={onClick}
      className="h-full w-full text-left"
    >
      <ClaimSurface
        padding="md"
        className={cn(
          'h-full transition-colors hover:border-[#C20C0C]/50',
          active ? 'border-[#C20C0C] ring-1 ring-[#C20C0C]/40' : '',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold tracking-tight">{hit.policyNumber ?? '—'}</p>
          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', COVER_STATE_PILL[state])}>
            {hit.statusLabel ?? COVER_STATE_LABEL[state]}
          </span>
        </div>
        {hit.registration ? (
          <span className="mt-2 inline-block rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-950">
            {hit.registration}
          </span>
        ) : null}
        <p className="mt-2 text-sm text-foreground">{hit.insuredName ?? 'Insured'}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Cover: {formatDayMonthYear(hit.coverFrom)} – {formatDayMonthYear(hit.coverTo)}
        </p>
        {hit.canRegister ? (
          <p className="mt-2 text-xs font-semibold text-emerald-700">Ready to register</p>
        ) : null}
      </ClaimSurface>
    </button>
  )
}