import { cn } from '@/lib/utils'
import { formatKes, type DashboardClaimRow } from '@/utils/claims'
import { claimsDetailPath } from '@/utils/enums'
import { ArrowRight, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dueLabel, initials, slaBadge } from './list-filters'

/** Small label-over-value box inside a card ("INSURER  APA Insurance"). */
function CardTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/50 px-3 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

/** One claim as a card. The whole card is a link to the claim. */
function ClaimCard({ claim }: { claim: DashboardClaimRow }) {
  const badge = slaBadge(claim)
  const due = dueLabel(claim)
  const isOverdue = claim.tat_badge === 'overdue'
  const progress = claim.documentsTotal > 0 ? (claim.documentsReceived / claim.documentsTotal) * 100 : 0

  return (
    <Link
      to={claimsDetailPath(claim.uuid)}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm transition hover:shadow-md',
        isOverdue ? 'border-[#C20C0C]' : 'border-border/50',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-[11px] font-medium text-muted-foreground">
          {claim.claim_number}
          {claim.external_claim_number ? ` · ${claim.external_claim_number}` : ''}
        </p>
        {badge && (
          <span
            className={cn(
              'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
              badge.tone === 'danger' ? 'bg-red-50 text-[#C20C0C]' : 'bg-amber-50 text-amber-800',
            )}
          >
            • {badge.label}
          </span>
        )}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-bold">{claim.claimant_name ?? '—'}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {claim.registration_number && (
              <span className="rounded-md border border-foreground/70 px-1.5 py-0.5 text-[11px] font-bold">
                {claim.registration_number}
              </span>
            )}
            {claim.claimType && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {claim.claimType}
              </span>
            )}
          </div>
        </div>
        <p className="shrink-0 text-base font-bold">{formatKes(claim.estLoss, claim.currency)}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <CardTile label="Insurer">
          <p className="truncate text-sm font-semibold">{claim.insurerName ?? '—'}</p>
        </CardTile>
        <CardTile label="Documents">
          <p className="text-sm font-semibold">
            {claim.documentsReceived} of {claim.documentsTotal}
          </p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-border" aria-hidden>
            <div
              className={cn('h-full rounded-full', isOverdue ? 'bg-[#C20C0C]' : 'bg-[#0d1220]')}
              style={{ width: `${progress}%` }}
            />
          </div>
        </CardTile>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-3">
        {claim.handler_name ? (
          <span className="inline-flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
              {initials(claim.handler_name)}
            </span>
            <span className="truncate">{claim.handler_name}</span>
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">Unassigned</span>
        )}
        <span className="inline-flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 text-sm',
              due.tone === 'late' ? 'font-semibold text-[#C20C0C]' : 'text-muted-foreground',
              due.tone === 'today' && 'font-semibold text-foreground',
            )}
          >
            <Clock className="size-3.5" />
            {due.text}
          </span>
          <span className="grid size-7 place-items-center rounded-full border border-border/70">
            <ArrowRight className="size-4" />
          </span>
        </span>
      </div>
    </Link>
  )
}

/** The Grid view: three cards across on a wide screen. */
export function ListCards({ claims }: { claims: DashboardClaimRow[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {claims.map((claim) => (
        <ClaimCard key={claim.uuid} claim={claim} />
      ))}
    </div>
  )
}
