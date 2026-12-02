import { cn } from '@/lib/utils'
import {
  coverProgress,
  formatDayMonthYear,
  todayInNairobi,
  type GateBanner,
  type GateStatus,
  type PolicySnapshot,
} from '@/utils/claims'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'

const TILE_TONE: Record<GateStatus, string> = {
  pass: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-red-200 bg-red-50 text-[#C20C0C]',
  fail: 'border-red-300 bg-red-100 text-red-800',
  unknown: 'border-border bg-muted/40 text-muted-foreground',
}

/** One label + value row under the dark tile. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2.5 text-sm last:border-b-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-words">{children}</dd>
    </div>
  )
}

/** Small tile for Premium, Risk note or Debit note. */
function GateTile({ title, value, status }: { title: string; value: string; status: GateStatus }) {
  return (
    <div className={cn('rounded-xl border px-3 py-2', TILE_TONE[status])}>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80">{title}</p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  )
}

function bannerOf(banners: GateBanner[], key: GateBanner['key']): GateBanner | undefined {
  return banners.find((banner) => banner.key === key)
}

/** Side card: which cover the claim will be registered under, and whether it passed the policy checks. */
export function PolicySnapshotCard({ policy }: { policy: PolicySnapshot }) {
  const progress = coverProgress(policy.issuedDate, policy.expiryDate)
  const today = todayInNairobi()
  const inForce = Boolean(policy.issuedDate && policy.expiryDate && policy.issuedDate <= today && today <= policy.expiryDate)
  const vehicle = policy.vehicles.find((item) => item.id === policy.selectedVehicleId) ?? policy.vehicles[0]
  const makeModel = [vehicle?.make, vehicle?.model].filter(Boolean).join(' ')

  const premium = bannerOf(policy.banners, 'premium')
  const risk = bannerOf(policy.banners, 'risk_note')
  const debit = bannerOf(policy.banners, 'debit')
  const premiumValue = policy.premiumPaid
    ? policy.premiumPaid.total > 0 && policy.premiumPaid.paid === policy.premiumPaid.total
      ? 'Fully paid'
      : `${policy.premiumPaid.paid} of ${policy.premiumPaid.total} paid`
    : (premium?.status === 'pass' ? 'Paid' : 'Unknown')

  const warning = [premium, risk, debit].find((banner) => banner && (banner.status === 'warning' || banner.status === 'fail'))

  return (
    <ClaimSurface className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">
            Policy <span className="text-[#C20C0C]">snapshot</span>
          </h3>
          <p className="text-sm text-muted-foreground">Claim will be registered under this cover.</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <ShieldCheck className="size-4" />
        </span>
      </div>

      <div className="rounded-2xl bg-[#0d1220] p-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">Policy no.</p>
          {inForce && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C20C0C]/30 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
              <span className="size-1.5 rounded-full bg-red-400" />
              Active
            </span>
          )}
        </div>
        <p className="mt-1 break-words text-xl font-bold tracking-tight">{policy.policyNumber ?? '—'}</p>
        <div className="mt-3 flex justify-between text-xs text-white/60">
          <span>{formatDayMonthYear(policy.issuedDate)}</span>
          <span>{formatDayMonthYear(policy.expiryDate)}</span>
        </div>
        {progress && (
          <>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#C20C0C]" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="mt-2 text-xs text-white/60">
              Day {progress.currentDay} of {progress.totalDays}
              {progress.daysLeft >= 0 && ` · ${progress.daysLeft} ${progress.daysLeft === 1 ? 'day' : 'days'} left`}
            </p>
          </>
        )}
      </div>

      <dl>
        <Row label="Registration">
          <span className="inline-flex flex-col items-end">
            {policy.registration && (
              <span className="rounded-md border-2 border-foreground/80 px-2 py-0.5 font-mono text-xs font-bold tracking-wider">
                {policy.registration}
              </span>
            )}
            {makeModel && <span className="mt-0.5 text-xs font-normal text-muted-foreground">{makeModel}</span>}
          </span>
        </Row>
        <Row label="Certificate">{policy.certificateNumber ?? '—'}</Row>
        <Row label="Insured">{policy.customerName ?? '—'}</Row>
        <Row label="Organisation">{policy.organizationName ?? '—'}</Row>
        <Row label="Insurer">{policy.insurerName ?? '—'}</Row>
        <Row label="Cover">
          {policy.coverType ?? <span className="font-normal text-muted-foreground">Not specified</span>}
        </Row>
      </dl>

      <div className="grid grid-cols-3 gap-2">
        <GateTile title="Premium" value={premiumValue} status={premium?.status ?? 'unknown'} />
        <GateTile title="Risk note" value={policy.riskNoteLabel ?? risk?.title ?? '—'} status={risk?.status ?? 'unknown'} />
        <GateTile title="Debit note" value={policy.debitNoteLabel ?? debit?.title ?? '—'} status={debit?.status ?? 'unknown'} />
      </div>

      {warning && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#C20C0C]" />
          <p>{warning.message}</p>
        </div>
      )}
    </ClaimSurface>
  )
}
