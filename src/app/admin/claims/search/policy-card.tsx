import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  coverProgress,
  coverStateOf,
  formatDayMonthYear,
  formatKes,
  hitVehicle,
  type PolicySearchHit,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { Award, FileText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ClaimStatTile, ClaimSurface } from '../claim-ui'
import { COVER_STATE_LABEL, COVER_STATE_PILL } from './cover-state'

/** "Premium fully paid", "1 of 3 instalments paid" or "Nothing paid". */
function premiumNote(hit: PolicySearchHit): string | null {
  if (!hit.premium) return null
  if (hit.premium.status === 'paid') return 'Premium fully paid'
  if (hit.premium.status === 'partial') return hit.premium.label ?? 'Premium partly paid'
  return 'Nothing paid yet'
}

type PolicyCardProps = {
  hit: PolicySearchHit
  /** Shows the View policy and Certificate buttons (the user may read DMVIC certificates). */
  canViewCertificate: boolean
  isDownloading: boolean
  onDownloadCertificate: (invoiceId: string) => void
  onRegister: (hit: PolicySearchHit) => void
}

/** The main card: the cover that matters most, with its dates, progress and actions. */
export function PolicyCard({ hit, canViewCertificate, isDownloading, onDownloadCertificate, onRegister }: PolicyCardProps) {
  const state = coverStateOf(hit)
  const progress = coverProgress(hit.coverFrom, hit.coverTo)
  const vehicle = hitVehicle(hit)
  const premium = premiumNote(hit)
  const chips = [hit.vehicleClass, hit.coverType].filter(Boolean)

  return (
    <ClaimSurface padding="none" className="overflow-hidden">
      {hit.canRegister ? (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#C20C0C] px-5 py-3 text-sm font-medium text-white">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4" />
            Active cover today · claims can be registered under this policy
          </span>
          {progress && progress.daysLeft >= 0 && (
            <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold">
              {progress.daysLeft} {progress.daysLeft === 1 ? 'day' : 'days'} left
            </span>
          )}
        </div>
      ) : (
        <div className="bg-muted/60 px-5 py-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{hit.statusLabel ?? COVER_STATE_LABEL[state]}</span>
          {hit.reason ? ` · ${hit.reason}` : ' · claims cannot be registered under this policy'}
        </div>
      )}

      <div className="flex flex-col gap-5 p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Policy number</p>
            <p className="mt-1 break-words text-2xl font-bold tracking-tight">{hit.policyNumber ?? '—'}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {hit.registration && (
                <span className="rounded-md border-2 border-amber-400 bg-amber-100 px-2.5 py-0.5 font-mono text-sm font-bold tracking-wider text-amber-950">
                  {hit.registration}
                </span>
              )}
              {chips.map((chip) => (
                <span key={chip} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {chip}
                </span>
              ))}
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', COVER_STATE_PILL[state])}>
                {hit.statusLabel ?? COVER_STATE_LABEL[state]}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Sum insured</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">
              {hit.sumInsured != null ? formatKes(hit.sumInsured, hit.premium?.currency ?? 'KES') : '—'}
            </p>
            {premium && (
              <p
                className={cn(
                  'mt-1 text-xs font-medium',
                  hit.premium?.status === 'paid' ? 'text-emerald-700' : 'text-amber-700',
                )}
              >
                {premium}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <ClaimStatTile label="Insured" value={hit.insuredName} />
          <ClaimStatTile label="Insurer" value={hit.insurerName} />
          <ClaimStatTile label="Cover from" value={formatDayMonthYear(hit.coverFrom)} />
          <ClaimStatTile label="Cover to" value={formatDayMonthYear(hit.coverTo)} />
        </div>

        {progress && (
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span className="uppercase tracking-wide">Cover period</span>
              <span>Day {progress.currentDay} of {progress.totalDays}</span>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Cover period elapsed"
            >
              <div
                className={cn('h-full rounded-full', state === 'active' ? 'bg-[#C20C0C]' : 'bg-slate-400')}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {canViewCertificate && hit.policyNumber && (
            <Link
              to={`${EROUTES.MOTOR_CERTIFICATES}?term=${encodeURIComponent(hit.policyNumber)}`}
              className={buttonVariants({ variant: 'outline' })}
            >
              <FileText className="size-4" />
              View policy
            </Link>
          )}
          {canViewCertificate && hit.invoiceId && (
            <Button
              type="button"
              variant="outline"
              disabled={isDownloading}
              onClick={() => onDownloadCertificate(hit.invoiceId!)}
            >
              <Award className="size-4" />
              {isDownloading ? 'Opening…' : 'Certificate'}
            </Button>
          )}
          <Button
            type="button"
            className="ml-auto rounded-xl bg-[#C20C0C] px-5 hover:bg-[#C20C0C]/90"
            disabled={!hit.canRegister}
            onClick={() => onRegister(hit)}
          >
            Register claim →
          </Button>
        </div>

        {vehicle?.label && !hit.registration && (
          <p className="text-xs text-muted-foreground">{vehicle.label}</p>
        )}
      </div>
    </ClaimSurface>
  )
}
