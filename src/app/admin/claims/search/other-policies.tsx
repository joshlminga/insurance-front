import { cn } from '@/lib/utils'
import {
  coverStateNote,
  coverStateOf,
  formatDayMonthYear,
  type PolicySearchHit,
} from '@/utils/claims'
import { ClaimSurface } from '../claim-ui'
import { COVER_STATE_LABEL, COVER_STATE_PILL } from './cover-state'

/** The covers that cannot take a claim, each with the reason in plain words. */
export function OtherPolicies({ hits }: { hits: PolicySearchHit[] }) {
  if (hits.length === 0) return null

  return (
    <ClaimSurface className="flex flex-col gap-2">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Other policies · {hits.length}
      </p>
      <ul className="divide-y divide-border/50">
        {hits.map((hit) => {
          const state = coverStateOf(hit)
          return (
            <li key={hit.certificateId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">
                  {hit.policyNumber ?? hit.certificateNumber ?? `Cover ${hit.certificateId}`}
                  {hit.registration && (
                    <span className="ml-2 font-mono text-xs font-medium text-muted-foreground">{hit.registration}</span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDayMonthYear(hit.coverFrom)} – {formatDayMonthYear(hit.coverTo)}
                  {' · '}
                  {coverStateNote(hit)}
                </p>
              </div>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', COVER_STATE_PILL[state])}>
                {COVER_STATE_LABEL[state]}
              </span>
            </li>
          )
        })}
      </ul>
    </ClaimSurface>
  )
}
