import { formatDayMonthYear, type ClaimDetail } from '@/utils/claims'
import { Car } from 'lucide-react'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'
import { handlerInitials } from '../new/register-helpers'

/** One label + value row (the value can have a small grey line under it). */
function Row({ label, children, sub }: { label: string; children: ReactNode; sub?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-3 text-sm last:border-b-0">
      <dt className="pt-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-words">
        {children}
        {sub && <span className="block text-xs font-normal text-muted-foreground">{sub}</span>}
      </dd>
    </div>
  )
}

const none = <span className="font-normal text-muted-foreground">—</span>

/** Left card: the policy and the loss, as saved on the claim. */
export function ClaimDetailsCard({ claim }: { claim: ClaimDetail }) {
  return (
    <ClaimSurface rounded="3xl" padding="md" className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">
            Claim <span className="text-[#C20C0C]">details</span>
          </h3>
          <p className="text-sm text-muted-foreground">Policy and registered loss metadata.</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Car className="size-4" />
        </span>
      </div>

      <dl className="mt-2">
        <Row label="Registration">
          {claim.registration_number ? (
            <span className="rounded-md border-2 border-foreground/80 bg-background px-2 py-0.5 text-xs font-bold tracking-wider">
              {claim.registration_number}
            </span>
          ) : none}
        </Row>
        <Row label="Policy no." sub={claim.insurerName}>{claim.policy_number ?? none}</Row>
        <Row label="Certificate no.">{claim.certificateNumber ?? none}</Row>
        <Row label="Claimant" sub={claim.customerEmail}>{claim.claimant_name ?? none}</Row>
        <Row label="Handler">
          {claim.handler_name ? (
            <span className="inline-flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
                {handlerInitials(claim.handler_name)}
              </span>
              {claim.handler_name}
            </span>
          ) : none}
        </Row>
        <Row label="Loss type">
          {claim.claimTypeName ? (
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#C20C0C]">
              {claim.claimTypeName}
            </span>
          ) : none}
        </Row>
        <Row label="Incident date">{claim.loss_date ? formatDayMonthYear(claim.loss_date) : none}</Row>
        <Row label="Notified to org.">
          {claim.notifiedToOrganizationDate ? formatDayMonthYear(claim.notifiedToOrganizationDate) : none}
        </Row>
        <Row label="Notified to insurer">
          {claim.notifiedToInsurerDate ? formatDayMonthYear(claim.notifiedToInsurerDate) : none}
        </Row>
        {claim.insurer_claim_number && <Row label="Insurer claim no.">{claim.insurer_claim_number}</Row>}
        {claim.handled_by === 'brokersuite360' && (
          <Row label="Handled by">BrokerSuite360</Row>
        )}
        {claim.external_claim_number && (
          <Row label="External claim no.">{claim.external_claim_number}</Row>
        )}
        {(claim.externalStatus?.label || claim.external_status_label) && (
          <Row label="External status">{claim.externalStatus?.label ?? claim.external_status_label}</Row>
        )}
        {claim.externalStatus?.acknowledgementStatus && (
          <Row label="Acknowledgement">{claim.externalStatus.acknowledgementStatus}</Row>
        )}
        {claim.externalStatus?.waitingOn?.label && (
          <Row label="Waiting on">{claim.externalStatus.waitingOn.label}</Row>
        )}
        {claim.externalStatus?.rejectionReason && (
          <Row label="Rejection reason">{claim.externalStatus.rejectionReason}</Row>
        )}
        {claim.coverType && <Row label="Cover">{claim.coverType}</Row>}
      </dl>

      {claim.note && (
        <div className="mt-3 rounded-2xl border border-border/40 bg-muted/20 px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Note</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{claim.note}</p>
        </div>
      )}
    </ClaimSurface>
  )
}
