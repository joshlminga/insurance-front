import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  formatClaimTime,
  formatDayMonthYear,
  formatKes,
  nairobiDateTime,
  splitClaimNumber,
  todayInNairobi,
  type RegisteredClaim,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { ShowToast } from '@/utils/utils'
import { Calendar, Check, FileText, LayoutDashboard, Paperclip } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ClaimHeroShell } from '../claim-ui'
import { handlerInitials } from './register-helpers'

/** The chip style used under the claim number. */
const chipClass = 'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80'

/** Three finished steps (all ticked). The middle and last line change with the claim. */
function Tracker({ steps }: { steps: { title: string; hint: string }[] }) {
  return (
    <ol className="flex items-center gap-3">
      {steps.map((step, index) => (
        <li key={step.title} className="flex flex-1 items-center gap-3 last:flex-none">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0d1220]">
            <Check className="size-4" />
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block text-sm font-semibold">{step.title}</span>
            <span className="block text-xs text-white/50">{step.hint}</span>
          </span>
          {index < steps.length - 1 && <span className="h-px flex-1 bg-[#C20C0C]" />}
        </li>
      ))}
    </ol>
  )
}

/** Copies the claim number and tells the clerk it worked. */
async function copyClaimNumber(claimNumber: string) {
  try {
    await navigator.clipboard.writeText(claimNumber)
    ShowToast.success('Claim number copied')
  } catch {
    ShowToast.error('Could not copy. Select the number and copy it by hand.')
  }
}

/** "Today · 21:14", or "02 Dec 2026 · 21:14" when the claim was registered on another day. */
function registeredHint(registeredAt: string | null): string {
  const parts = nairobiDateTime(registeredAt)
  if (!parts) return 'Just now'
  const day = parts.date === todayInNairobi() ? 'Today' : formatDayMonthYear(parts.date)
  return `${day} · ${formatClaimTime(registeredAt)}`
}

/** Breadcrumb row, then the dark banner with the claim number, chips, amount, handler and the finished stepper. */
export function RegisteredHero({ claim }: { claim: RegisteredClaim }) {
  const { prefix, sequence } = splitClaimNumber(claim.claimNumber)
  const documentsHint = claim.documentMode === 'no_documents'
    ? 'Marked pending'
    : claim.documents.received > 0
      ? `${claim.documents.received} attached`
      : 'None attached'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link to={EROUTES.CLAIMS} className="hover:underline">Dashboard</Link>
          {' / '}
          <Link to={EROUTES.CLAIMS_LIST} className="hover:underline">Claims</Link>
          {' / '}
          <span className="font-semibold text-foreground">Claim registered</span>
        </nav>
        <div className="flex gap-2">
          <Link to={EROUTES.CLAIMS} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full')}>
            <LayoutDashboard className="size-3.5" />
            Dashboard
          </Link>
          <Link to={EROUTES.CLAIMS_LIST} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full')}>
            <FileText className="size-3.5" />
            View all claims
          </Link>
        </div>
      </div>

      <ClaimHeroShell>
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#C20C0C] text-white ring-8 ring-[#C20C0C]/25">
                <Check className="size-7" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
                  Claim registered successfully
                </p>
                <h2 className="mt-1 break-all text-2xl font-bold tracking-tight md:text-3xl">
                  {prefix}
                  <span className="text-red-400">{sequence}</span>
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={chipClass} onClick={() => void copyClaimNumber(claim.claimNumber)}>
                    <Paperclip className="size-3" />
                    Copy claim no.
                  </button>
                  {claim.statusLabel && (
                    <span className={cn(chipClass, 'border-red-400/40 bg-red-500/10 text-red-200')}>
                      <span className="size-1.5 rounded-full bg-red-400" />
                      {claim.statusLabel}
                    </span>
                  )}
                  {claim.dueDate && (
                    <span className={chipClass}>
                      <Calendar className="size-3" />
                      Due {formatDayMonthYear(claim.dueDate)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-8">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Claimed</p>
                <p className="mt-1 text-xl font-bold">
                  {claim.claimedAmount ? formatKes(claim.claimedAmount, claim.currency) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Handler</p>
                <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold">
                  {claim.handlerName ? (
                    <>
                      <span className="flex size-6 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#0d1220]">
                        {handlerInitials(claim.handlerName)}
                      </span>
                      {claim.handlerName}
                    </>
                  ) : 'Unassigned'}
                </p>
              </div>
            </div>
          </div>

          <Tracker
            steps={[
              { title: 'Claim details', hint: 'Parties, type & dates' },
              { title: 'Documents', hint: documentsHint },
              { title: 'Registered', hint: registeredHint(claim.registeredAt) },
            ]}
          />
        </div>
      </ClaimHeroShell>
    </div>
  )
}
