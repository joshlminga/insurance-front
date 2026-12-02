import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { todayInNairobi, type PolicySnapshot } from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { ArrowLeft, Check, Clock, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ClaimHeroShell } from '../claim-ui'
import { formatDraftTime } from './register-helpers'

export type RegisterStep = 'details' | 'documents'

const STEPS = [
  { title: 'Claim details', hint: 'Parties, type & dates' },
  { title: 'Documents', hint: 'Upload or mark pending' },
  { title: 'Register', hint: 'Review & submit' },
]

/** The three circles under the title: done = tick, current = red ring, later = grey. */
function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-3">
      {STEPS.map((step, index) => {
        const number = index + 1
        const done = number < current
        const active = number === current
        return (
          <li key={step.title} className="flex flex-1 items-center gap-3 last:flex-none">
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                done && 'bg-white text-[#0d1220]',
                active && 'bg-[#C20C0C] text-white ring-4 ring-[#C20C0C]/30',
                !done && !active && 'bg-white/10 text-white/50',
              )}
            >
              {done ? <Check className="size-4" /> : number}
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className={cn('block text-sm font-semibold', !done && !active && 'text-white/60')}>{step.title}</span>
              <span className="block text-xs text-white/50">{step.hint}</span>
            </span>
            {number < STEPS.length && (
              <span className={cn('h-px flex-1', done ? 'bg-[#C20C0C]' : 'bg-white/20')} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

type RegisterHeroProps = {
  policy: PolicySnapshot
  step: RegisterStep
  /** True while the claim is being sent (step 3 is lit). */
  isSubmitting: boolean
  /** ISO time of the last autosave, or null when nothing is saved. */
  savedAt: string | null
  onBackToSearch: () => void
}

/** Breadcrumb row, then the dark banner with the title, the draft badge and the stepper. */
export function RegisterHero({ policy, step, isSubmitting, savedAt, onBackToSearch }: RegisterHeroProps) {
  const today = todayInNairobi()
  const inForce = Boolean(policy.issuedDate && policy.expiryDate && policy.issuedDate <= today && today <= policy.expiryDate)
  const current = isSubmitting ? 3 : step === 'details' ? 1 : 2
  const underPolicy = [
    policy.policyNumber ? `Under policy ${policy.policyNumber}` : null,
    policy.insurerName,
    inForce ? 'Active cover' : null,
  ].filter(Boolean).join(' · ')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link to={EROUTES.CLAIMS} className="hover:underline">Dashboard</Link>
          {' / '}
          <Link to={EROUTES.CLAIMS_LIST} className="hover:underline">Claims</Link>
          {' / '}
          <span className="font-semibold text-foreground">Register claim</span>
        </nav>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onBackToSearch}>
            <ArrowLeft className="size-3.5" />
            Back to search
          </Button>
          <Link to={EROUTES.CLAIMS_LIST} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full')}>
            <FileText className="size-3.5" />
            View all claims
          </Link>
        </div>
      </div>

      <ClaimHeroShell>
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
                New motor claim{policy.registration ? ` · ${policy.registration}` : ''}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                Register a <span className="text-red-400">claim</span>
              </h2>
              {underPolicy && <p className="mt-1 text-sm text-white/60">{underPolicy}</p>}
            </div>
            {savedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/70">
                <Clock className="size-3" />
                Draft autosaved {formatDraftTime(savedAt)}
              </span>
            )}
          </div>
          <Stepper current={current} />
        </div>
      </ClaimHeroShell>
    </div>
  )
}
