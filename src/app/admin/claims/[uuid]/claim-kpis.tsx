import { cn } from '@/lib/utils'
import { formatKes, type ClaimDetail, type GateBanner, type GateStatus } from '@/utils/claims'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'

const pillTone: Record<GateStatus, string> = {
  pass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  fail: 'border-red-200 bg-red-50 text-red-800',
  unknown: 'border-border bg-muted text-muted-foreground',
}

const labelClass = 'text-[11px] font-semibold uppercase tracking-widest text-muted-foreground'

function Pill({ status, children }: { status: GateStatus; children: ReactNode }) {
  return (
    <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold', pillTone[status])}>
      {children}
    </span>
  )
}

/** One cell of the strip: small label, a value, an optional pill and a grey line under it. */
function Tile({
  label,
  pill,
  children,
  sub,
  className,
}: {
  label: string
  pill?: ReactNode
  children: ReactNode
  sub?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5 p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className={labelClass}>{label}</p>
        {pill}
      </div>
      <div className="text-xl font-bold">{children}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  )
}

/** The policy check message, shown only when the check did not pass. */
function gateNote(banner: GateBanner | undefined) {
  return banner && banner.status !== 'pass' ? banner.message : null
}

/** Four tiles under the banner: estimated loss, premium, risk note and debit note. */
export function ClaimKpis({ claim }: { claim: ClaimDetail }) {
  const banner = (key: GateBanner['key']) => claim.banners.find((item) => item.key === key)
  const premiumBanner = banner('premium')
  const riskBanner = banner('risk_note')
  const debitBanner = banner('debit')
  const amount = Number(claim.claimedAmount)
  const premium = claim.premium

  return (
    <ClaimSurface rounded="3xl" padding="none" className="grid divide-y divide-border/50 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
      <Tile
        label="Estimated loss"
        sub={claim.coverType ? `${claim.coverType} cover` : null}
      >
        <span className="text-[#C20C0C]">
          {claim.claimedAmount && Number.isFinite(amount) ? formatKes(amount, claim.currency) : '—'}
        </span>
      </Tile>

      <Tile
        label="Premium status"
        pill={premium && <Pill status={premiumBanner?.status ?? 'unknown'}>{premium.percent}% paid</Pill>}
        sub={gateNote(premiumBanner)}
      >
        {premium ? (
          <>
            {premium.paidCount} of {premium.totalCount} {premium.totalCount === 1 ? 'instalment' : 'instalments'}
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={premium.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-[#C20C0C]" style={{ width: `${premium.percent}%` }} />
            </div>
          </>
        ) : '—'}
      </Tile>

      {/* The API sends a status for these two, not a note number, so the status is the headline. */}
      <Tile
        label="Risk note"
        pill={riskBanner && <Pill status={riskBanner.status}>{riskBanner.status === 'pass' ? 'In force' : 'Check'}</Pill>}
        sub={gateNote(riskBanner) ?? (claim.policy_number ? `Linked to policy ${claim.policy_number}` : null)}
      >
        {claim.riskNoteLabel ?? '—'}
      </Tile>

      <Tile
        label="Debit note"
        pill={debitBanner && <Pill status={debitBanner.status}>{debitBanner.status === 'pass' ? 'OK' : 'Check'}</Pill>}
        sub={gateNote(debitBanner) ?? (claim.certificateNumber ? `Certificate ${claim.certificateNumber}` : null)}
      >
        {claim.debitNoteLabel ?? '—'}
      </Tile>
    </ClaimSurface>
  )
}
