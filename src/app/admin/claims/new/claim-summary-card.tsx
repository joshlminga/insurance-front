import {
  addCalendarDays,
  formatDayMonthYear,
  formatKes,
  type ClaimTypeOption,
  type PolicySnapshot,
} from '@/utils/claims'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'
import type { ClaimRegisterValues } from '../claims-schema'
import { handlerInitials } from './register-helpers'

/** One label + value row. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/40 py-2.5 text-sm last:border-b-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-words">{children}</dd>
    </div>
  )
}

type ClaimSummaryCardProps = {
  policy: PolicySnapshot
  values: ClaimRegisterValues
  type: ClaimTypeOption | undefined
  handlerName: string | null
  /** Set on step 2, to show the "From step 1 · Edit" link. */
  onEdit?: () => void
}

/** Side card that fills in as the clerk types: a quick read-back of the claim. */
export function ClaimSummaryCard({ policy, values, type, handlerName, onEdit }: ClaimSummaryCardProps) {
  const amount = Number(values.claimed_amount.replace(/,/g, ''))
  const due = values.notified_to_organization_date && /^\d+$/.test(values.tat_days)
    ? addCalendarDays(values.notified_to_organization_date, Number(values.tat_days))
    : null
  const none = <span className="font-normal text-muted-foreground">—</span>

  return (
    <ClaimSurface className="flex flex-col gap-2">
      <div>
        <h3 className="text-lg font-bold">
          Claim <span className="text-[#C20C0C]">summary</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {onEdit ? (
            <>
              From step 1 ·{' '}
              <button type="button" onClick={onEdit} className="font-semibold text-[#C20C0C] hover:underline">
                Edit
              </button>
            </>
          ) : (
            'Fills in as you go.'
          )}
        </p>
      </div>

      <dl>
        <Row label="Claimant">{values.claimant_name || policy.customerName || none}</Row>
        <Row label="Claim type">
          {type ? (
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#C20C0C]">
              {type.name}
            </span>
          ) : none}
        </Row>
        <Row label="Date of loss">{values.loss_date ? formatDayMonthYear(values.loss_date) : none}</Row>
        <Row label="Claimed amount">{Number.isFinite(amount) && amount > 0 ? formatKes(amount) : none}</Row>
        <Row label="Handler">
          {handlerName ? (
            <span className="inline-flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
                {handlerInitials(handlerName)}
              </span>
              {handlerName}
            </span>
          ) : none}
        </Row>
        <Row label="Expected by">
          {due ? (
            <span className="inline-flex flex-col items-end">
              {formatDayMonthYear(due)}
              <span className="text-xs font-normal text-muted-foreground">{values.tat_days}-day TAT</span>
            </span>
          ) : none}
        </Row>
      </dl>
    </ClaimSurface>
  )
}
