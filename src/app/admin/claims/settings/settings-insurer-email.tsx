import { Button } from '@/components/ui/button'
import { UseApiMutation } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import { CLAIMS_API, type ClaimSettingsInsurer } from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { AlertTriangle, ArrowRight, Send, Zap } from 'lucide-react'
import { useState } from 'react'
import { ClaimSurface } from '../claim-ui'
import { InsurerAvatar } from './settings-insurer-list'

const COMING_SOON = 'Coming soon'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Split a comma-separated CC box into trimmed addresses (blank pieces dropped). */
function parseCcInput(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

/** "CIC General email": the claims inbox for one insurer, plus a preview of where a new claim notice goes. */
export function SettingsInsurerEmail({
  insurer,
  orgContextHeaders,
  onSaved,
}: {
  insurer: ClaimSettingsInsurer | null
  orgContextHeaders?: Record<string, string>
  onSaved: () => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const savedEmail = insurer?.claimsEmail ?? ''
  const savedCc = insurer?.claimsCc ?? []
  const savedCcText = savedCc.join(', ')
  const [claimsEmail, setClaimsEmail] = useState(savedEmail)
  const [claimsCc, setClaimsCc] = useState(savedCcText)

  // Show the saved addresses again when another insurer is picked or the save comes back.
  const sourceKey = `${insurer?.id ?? ''}|${savedEmail}|${savedCcText}`
  const [loadedKey, setLoadedKey] = useState(sourceKey)
  if (loadedKey !== sourceKey) {
    setLoadedKey(sourceKey)
    setClaimsEmail(savedEmail)
    setClaimsCc(savedCcText)
  }

  const save = UseApiMutation<
    SubmitResponse,
    { insurer_organization_id: number; claims_email: string; claims_cc: string[] }
  >({
    url: CLAIMS_API.settings,
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Claims email saved')
        onSaved()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  if (!insurer) {
    return (
      <ClaimSurface rounded="3xl" padding="lg">
        <p className="text-sm text-muted-foreground">Select an insurer to set its claims email.</p>
      </ClaimSurface>
    )
  }

  const trimmed = claimsEmail.trim()
  const ccList = parseCcInput(claimsCc)
  const invalidCc = ccList.find((address) => !EMAIL_PATTERN.test(address))
  const isValid = EMAIL_PATTERN.test(trimmed) && !invalidCc
  const isDirty = trimmed !== savedEmail || ccList.join(',') !== savedCc.join(',')
  const isConfigured = Boolean(savedEmail)

  return (
    <div className="flex flex-col gap-5">
      <ClaimSurface rounded="3xl" padding="lg">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            if (!EMAIL_PATTERN.test(trimmed)) {
              ShowToast.error('Enter a valid claims email.')
              return
            }
            if (invalidCc) {
              ShowToast.error(`Enter a valid CC address (${invalidCc}).`)
              return
            }
            save.mutate({
              insurer_organization_id: Number(insurer.id),
              claims_email: trimmed,
              claims_cc: ccList,
            })
          }}
        >
          <div className="flex flex-wrap items-start gap-4">
            <InsurerAvatar name={insurer.name} dark size="lg" />
            <div className="min-w-0 flex-1">
              <h3 className="text-2xl font-bold tracking-tight">
                {insurer.name} <span className="text-[#C20C0C]">email</span>
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Statutory claim notices for this insurer go to the addresses below.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold',
                isConfigured ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-[#C20C0C]',
              )}
            >
              <span className={cn('size-1.5 rounded-full', isConfigured ? 'bg-emerald-600' : 'bg-[#C20C0C]')} />
              {isConfigured ? 'Configured' : 'Not configured'}
            </span>
          </div>

          {!isConfigured && insurer.openClaimsCount > 0 ? (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/70 px-5 py-4 text-sm">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-[#C20C0C]" />
              <p>
                <span className="font-semibold text-[#C20C0C]">
                  {insurer.openClaimsCount} open {insurer.openClaimsCount === 1 ? 'claim has' : 'claims have'} no insurer inbox.
                </span>{' '}
                Add a claims email to route notices directly to {insurer.name}.
              </p>
            </div>
          ) : null}

          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="claims-email" className="text-sm font-semibold">
                Claims email <span className="text-[#C20C0C]">*</span>
              </label>
              <input
                id="claims-email"
                type="email"
                value={claimsEmail}
                onChange={(event) => setClaimsEmail(event.target.value)}
                placeholder="claims@insurer.example"
                className={cn(
                  'h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition',
                  'focus:border-[#C20C0C] focus:ring-4 focus:ring-[#C20C0C]/10',
                  trimmed && !EMAIL_PATTERN.test(trimmed) ? 'border-[#C20C0C]' : 'border-border/70',
                )}
              />
              <p className="text-sm text-muted-foreground">Primary inbox for new claim notices.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="claims-cc" className="text-sm font-semibold">CC (optional)</label>
              <input
                id="claims-cc"
                type="text"
                value={claimsCc}
                onChange={(event) => setClaimsCc(event.target.value)}
                placeholder="underwriting@insurer.example"
                className={cn(
                  'h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition',
                  'focus:border-[#C20C0C] focus:ring-4 focus:ring-[#C20C0C]/10',
                  invalidCc ? 'border-[#C20C0C]' : 'border-border/70',
                )}
              />
              <p className="text-sm text-muted-foreground">Separate multiple addresses with commas.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-6">
            <Button type="button" variant="outline" className="rounded-full" disabled title={COMING_SOON}>
              <Send className="size-4" />
              Send test email
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={!isDirty || save.isPending}
                onClick={() => {
                  setClaimsEmail(savedEmail)
                  setClaimsCc(savedCcText)
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full bg-[#C20C0C] pl-6 pr-2 hover:bg-[#C20C0C]/90"
                disabled={!isDirty || !isValid || save.isPending}
              >
                {save.isPending ? 'Saving…' : 'Save insurer email'}
                <span className="ml-2 flex size-7 items-center justify-center rounded-full bg-white/15">
                  <ArrowRight className="size-4" />
                </span>
              </Button>
            </div>
          </div>
        </form>
      </ClaimSurface>

      <ClaimSurface rounded="3xl" padding="lg" className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">
              Routing <span className="text-[#C20C0C]">preview</span>
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">How an insurer claim notice will travel once saved.</p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted/60">
            <Zap className="size-4" />
          </span>
        </div>
        <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1.3fr]">
          <RouteStep label="Trigger" value="Claim notice sent" />
          <ArrowRight className="mx-auto size-4 rotate-90 text-muted-foreground md:rotate-0" />
          <RouteStep label="Template" value="Insurer claim notice" />
          <ArrowRight className="mx-auto size-4 rotate-90 text-muted-foreground md:rotate-0" />
          <RouteStep
            label="Delivered to"
            value={isValid ? trimmed : 'No inbox set'}
            hint={ccList.length > 0 ? `CC: ${ccList.join(', ')}` : undefined}
            highlight
            muted={!isValid}
          />
        </div>
      </ClaimSurface>
    </div>
  )
}

function RouteStep({
  label,
  value,
  hint,
  highlight = false,
  muted = false,
}: {
  label: string
  value: string
  hint?: string
  highlight?: boolean
  muted?: boolean
}) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-2xl border px-5 py-4',
        highlight ? 'border-[#C20C0C] bg-red-50/60' : 'border-border/60 bg-muted/30',
      )}
    >
      <p className={cn('text-[11px] font-semibold uppercase tracking-widest', highlight ? 'text-[#C20C0C]' : 'text-muted-foreground')}>
        {label}
      </p>
      <p className={cn('mt-1 truncate font-semibold', muted && 'text-muted-foreground')}>{value}</p>
      {hint ? <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
