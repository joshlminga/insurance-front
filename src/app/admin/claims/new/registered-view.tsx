import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { RegisteredClaim } from '@/utils/claims'
import { EROUTES, claimsDetailPath } from '@/utils/enums'
import { ArrowRight, FileText, Plus } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ClaimSurface } from '../claim-ui'
import { AuditCard } from './audit-card'
import { ClaimRecordCard } from './claim-record-card'
import { NextStepsCard } from './next-steps-card'
import { RegisteredHero } from './registered-hero'

type RegisteredViewProps = {
  claim: RegisteredClaim
  /** Back to a fresh search. */
  onRegisterAnother: () => void
}

/** The screen after a claim is saved: hero, what happens next, the saved record and the audit line. */
export function RegisteredView({ claim, onRegisterAnother }: RegisteredViewProps) {
  // Start at the top so the clerk sees the hero first.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <RegisteredHero claim={claim} />

      {claim.documentsDeferred ? (
        <ClaimSurface rounded="3xl" padding="sm" className="border-amber-200 bg-amber-50">
          <p className="text-sm text-amber-950">
            Document files are saved in Acensure and have not been sent to BrokerSuite360 yet.
            You can attach remaining items from the claim page.
          </p>
        </ClaimSurface>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <NextStepsCard claim={claim} />

          <ClaimSurface rounded="3xl" padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onRegisterAnother}>
                <Plus className="size-3.5" />
                Register another
              </Button>
              <Link to={EROUTES.CLAIMS_LIST} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full')}>
                <FileText className="size-3.5" />
                View all claims
              </Link>
            </div>
            {claim.uuid && (
              <Link
                to={claimsDetailPath(claim.uuid)}
                className={cn(buttonVariants(), 'rounded-full bg-[#C20C0C] px-6 hover:bg-[#a00a0a]')}
              >
                Open claim
                <ArrowRight className="size-4" />
              </Link>
            )}
          </ClaimSurface>
        </div>

        <div className="flex flex-col gap-4">
          <ClaimRecordCard claim={claim} />
          <AuditCard claim={claim} />
        </div>
      </div>
    </div>
  )
}
