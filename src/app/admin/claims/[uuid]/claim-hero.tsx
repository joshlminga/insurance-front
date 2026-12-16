import { cn } from '@/lib/utils'
import {
  brokersuiteClaimProgress,
  claimProgress,
  formatClaimDateTime,
  formatDayMonthYear,
  isBrokerSuiteReviewOverdue,
  splitClaimNumber,
  tatBadgeLabel,
  type ClaimDetail,
  type ClaimProgressStep,
  type TatBadge,
} from '@/utils/claims'
import { Calendar, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { ClaimHeroShell } from '../claim-ui'

const chipClass = 'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80'

/** TAT chip colours that read well on the dark banner. */
const tatChipTone: Record<TatBadge, string> = {
  on_track: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
  due_soon: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  overdue: 'border-red-400/40 bg-red-500/10 text-red-200',
  closed: 'border-white/15 bg-white/5 text-white/70',
}

/** "23 days left", "Due today", or "3 days overdue". */
function daysLeftText(days: number | null): string | null {
  if (days === null) return null
  if (days === 0) return 'due today'
  const count = Math.abs(days)
  const unit = count === 1 ? 'day' : 'days'
  return days > 0 ? `${count} ${unit} left` : `${count} ${unit} overdue`
}

/** The four steps on one line: a dot, "STEP 01", the title, a hint and the date it was reached. */
function Tracker({ steps }: { steps: ClaimProgressStep[] }) {
  return (
    <ol className="relative grid grid-cols-2 gap-y-5 md:grid-cols-4">
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex flex-col gap-1 pr-4">
          {/* Line from this dot to the next one: red once the step is done. */}
          {index < steps.length - 1 && (
            <span
              className={cn(
                'absolute left-4 top-[7px] hidden h-px w-full md:block',
                step.state === 'done' ? 'bg-[#C20C0C]' : 'bg-white/20',
              )}
            />
          )}
          <span
            className={cn(
              'relative z-[1] flex size-4 items-center justify-center rounded-full',
              step.state === 'done' && 'bg-[#C20C0C] text-white',
              step.state === 'current' && 'bg-[#0d1220] ring-2 ring-[#C20C0C]',
              step.state === 'upcoming' && 'bg-[#0d1220] ring-2 ring-white/25',
            )}
          >
            {step.state === 'done' && <Check className="size-2.5" />}
            {step.state === 'current' && <span className="size-1.5 rounded-full bg-[#C20C0C]" />}
          </span>
          <span className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-white/40">
            Step {String(index + 1).padStart(2, '0')}
          </span>
          <span className={cn('text-sm font-semibold', step.state === 'upcoming' && 'text-white/60')}>{step.title}</span>
          <span className="text-xs text-white/50">{step.at ? formatClaimDateTime(step.at) : step.hint}</span>
        </li>
      ))}
    </ol>
  )
}

type ClaimHeroProps = {
  claim: ClaimDetail
  /** The Edit details / Change status / Re-check buttons (and their dialogs). */
  actions: ReactNode
}

/** Dark banner: claim number, status chips, the action buttons and the four-step tracker. */
export function ClaimHero({ claim, actions }: ClaimHeroProps) {
  const { prefix, sequence } = splitClaimNumber(claim.claim_number)
  const daysLeft = daysLeftText(claim.tatDaysRemaining)
  // BrokerSuite360 owns the lifecycle, so the tracker follows that status instead of Acensure claim.status.
  const steps = claim.handled_by === 'brokersuite360'
    ? brokersuiteClaimProgress(claim.externalStatus)
    : claimProgress(claim.status, claim.history)
  const reviewOverdue = claim.handled_by === 'brokersuite360' && isBrokerSuiteReviewOverdue(claim.externalStatus)

  return (
    <ClaimHeroShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
              Motor claim{claim.claimTypeName ? ` · ${claim.claimTypeName}` : ''}
            </p>
            <h2 className="mt-1 break-all text-2xl font-bold tracking-tight md:text-3xl">
              {prefix}
              <span className="text-red-400">{sequence}</span>
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className={cn(chipClass, 'border-red-400/40 bg-red-500/10 text-red-200')}>
                <span className="size-1.5 rounded-full bg-red-400" />
                {claim.status_label}
              </span>
              {reviewOverdue && (
                <span className={cn(chipClass, 'border-amber-400/40 bg-amber-500/10 text-amber-200')}>
                  Over 24 hours waiting
                </span>
              )}
              {claim.tat_badge && (
                <span className={cn(chipClass, tatChipTone[claim.tat_badge])}>
                  {tatBadgeLabel(claim.tat_badge)}
                </span>
              )}
              {claim.tat_due_date && (
                <span className={chipClass}>
                  <Calendar className="size-3" />
                  Due {formatDayMonthYear(claim.tat_due_date)}
                  {daysLeft ? ` · ${daysLeft}` : ''}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>

        {/* Four-step tracker. BrokerSuite360 claims pass brokersuiteClaimProgress(); others use claimProgress(). */}
        <Tracker steps={steps} />
      </div>
    </ClaimHeroShell>
  )
}
