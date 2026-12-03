import { formatClaimStamp, type RegisteredClaim } from '@/utils/claims'
import { History } from 'lucide-react'
import { ClaimSurface } from '../claim-ui'

/** Small footer card: who registered the claim and when. */
export function AuditCard({ claim }: { claim: RegisteredClaim }) {
  return (
    <ClaimSurface padding="sm" className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <History className="size-4" />
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-semibold">Registered by {claim.registeredBy ?? 'staff'}</p>
        <p className="text-xs text-muted-foreground">
          {formatClaimStamp(claim.registeredAt)} · added to audit trail
        </p>
      </div>
    </ClaimSurface>
  )
}
