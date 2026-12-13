import { cn } from '@/lib/utils'
import { formatKes, type DashboardClaimRow } from '@/utils/claims'
import { claimsDetailPath } from '@/utils/enums'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { STATUS_PILL, dueLabel, initials } from './list-filters'

/** The List view: one compact row per claim. */
export function ListTable({ claims }: { claims: DashboardClaimRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/50 bg-card p-2 shadow-sm md:p-4">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            <th className="pb-2 pl-2 font-semibold">Claim</th>
            <th className="pb-2 font-semibold">Claimant</th>
            <th className="pb-2 font-semibold">Insurer</th>
            <th className="pb-2 font-semibold">Est. loss</th>
            <th className="pb-2 font-semibold">Status</th>
            <th className="pb-2 font-semibold">Docs</th>
            <th className="pb-2 font-semibold">Handler</th>
            <th className="pb-2 font-semibold">Due</th>
            <th className="pb-2" />
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => {
            const due = dueLabel(claim)
            return (
              <tr key={claim.uuid} className="border-t border-border/50">
                <td className="py-3 pl-2 pr-3">
                  <Link to={claimsDetailPath(claim.uuid)} className="font-semibold hover:underline">
                    {claim.claim_number}
                    {claim.external_claim_number ? (
                      <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
                        Ext: {claim.external_claim_number}
                      </span>
                    ) : null}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {[claim.registration_number, claim.claimType].filter(Boolean).join(' · ') || '—'}
                  </p>
                </td>
                <td className="py-3 pr-3 font-medium">{claim.claimant_name ?? '—'}</td>
                <td className="py-3 pr-3">{claim.insurerName ?? '—'}</td>
                <td className="py-3 pr-3 font-medium">{formatKes(claim.estLoss, claim.currency)}</td>
                <td className="py-3 pr-3">
                  <span
                    className={cn(
                      'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                      STATUS_PILL[claim.status] ?? 'border-border bg-muted/50 text-muted-foreground',
                    )}
                  >
                    {claim.status_label}
                  </span>
                </td>
                <td className="py-3 pr-3">
                  {claim.documentsReceived} of {claim.documentsTotal}
                </td>
                <td className="py-3 pr-3">
                  {claim.handler_name ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
                        {initials(claim.handler_name)}
                      </span>
                      {claim.handler_name}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Unassigned</span>
                  )}
                </td>
                <td className={cn('py-3 pr-3', due.tone === 'late' && 'font-semibold text-[#C20C0C]')}>{due.text}</td>
                <td className="py-3 pr-2 text-right">
                  <Link
                    to={claimsDetailPath(claim.uuid)}
                    aria-label={`Open ${claim.claim_number}`}
                    className="inline-grid size-8 place-items-center rounded-full border border-border/70 hover:bg-muted"
                  >
                    <ArrowRight className="size-4" />
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
