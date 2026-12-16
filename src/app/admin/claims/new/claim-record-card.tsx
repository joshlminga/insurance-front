import { formatDayMonthYear, type RegisteredClaim } from '@/utils/claims'
import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'

/** One label + value row (the value can have a small grey line under it). */
function Row({ label, children, sub }: { label: string; children: ReactNode; sub?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-3 text-sm last:border-b-0">
      <dt className="pt-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-words">
        {children}
        {sub && <span className="block text-xs font-normal text-muted-foreground">{sub}</span>}
      </dd>
    </div>
  )
}

/** Side card: the claim as it was saved. */
export function ClaimRecordCard({ claim }: { claim: RegisteredClaim }) {
  const none = <span className="font-normal text-muted-foreground">—</span>
  const { received, total } = claim.documents
  const percent = total > 0 ? Math.round((received / total) * 100) : 0

  return (
    <ClaimSurface rounded="3xl" padding="md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">
            Claim <span className="text-[#C20C0C]">record</span>
          </h3>
          <p className="text-sm text-muted-foreground">As registered.</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <ShieldCheck className="size-4" />
        </span>
      </div>

      <dl className="mt-2">
        <Row label="Claim no.">{claim.claimNumber}</Row>
        {claim.handledBy === 'brokersuite360' ? (
          <Row label="BrokerSuite360">{claim.externalClaimNumber ?? none}</Row>
        ) : null}
        <Row label="Policy" sub={claim.insurerName}>{claim.policyNumber ?? none}</Row>
        <Row label="Vehicle" sub={claim.vehicleLabel}>
          {claim.registration ? (
            <span className="rounded-md border-2 border-foreground/80 bg-background px-2 py-0.5 text-xs font-bold tracking-wider">
              {claim.registration}
            </span>
          ) : none}
        </Row>
        <Row label="Claimant">{claim.claimantName ?? none}</Row>
        <Row label="Claim type">
          {claim.claimTypeName ? (
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#C20C0C]">
              {claim.claimTypeName}
            </span>
          ) : none}
        </Row>
        <Row label="Date of loss">{claim.lossDate ? formatDayMonthYear(claim.lossDate) : none}</Row>
        <Row
          label="Notified"
          sub={claim.notifiedInsurerDate ? `${claim.insurerName ?? 'Insurer'}: ${formatDayMonthYear(claim.notifiedInsurerDate)}` : null}
        >
          {claim.notifiedOrgDate ? formatDayMonthYear(claim.notifiedOrgDate) : none}
        </Row>
        <Row label="Documents">
          {total > 0 ? `${received} of ${total}` : none}
        </Row>
      </dl>

      {total > 0 && (
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[#C20C0C]" style={{ width: `${percent}%` }} />
        </div>
      )}
    </ClaimSurface>
  )
}
