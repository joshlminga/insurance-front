import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ReuseableInput } from '@/dev/core'
import { UseApiMutation } from '@/hooks/hooks'
import { useActionWaitHold } from '@/hooks/use-action-wait-hold'
import { cn } from '@/lib/utils'
import { UseAuth } from '@/stores/auth-store'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  CLAIM_NOTE_WORD_LIMIT,
  countWords,
  formatDayMonthYear,
  normalizeRegisteredClaim,
  todayInNairobi,
  type RegisteredClaim,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { EROUTES } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, CarFront, Eye, Flame, ShieldAlert, Tag, Zap, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { ClaimHeroShell, ClaimSurface, claimFieldClass } from '../claim-ui'
import { claimTypeIconKey, type ClaimTypeIconKey } from '../new/register-helpers'
import { Bs360DocumentChecklist } from './bs360-document-checklist'
import {
  bs360DocumentSelection,
  bs360LossDateBounds,
  buildBs360RegisterFormData,
  buildBs360RegisterPayload,
  initialBs360DocumentChoices,
  initialBs360RegisterValues,
  makeBs360RegisterSchema,
  shouldLockPrefill,
  type AcensureCertificateMatch,
  type Bs360DocumentChoice,
  type Bs360RegisterValues,
  type Bs360Vehicle,
} from './bs360-register-schema'

const TYPE_ICONS: Record<ClaimTypeIconKey, LucideIcon> = {
  accident: CarFront,
  flood: Zap,
  theft: ShieldAlert,
  windscreen: Eye,
  fire: Flame,
  default: Tag,
}

type Bs360LogClaimFormProps = {
  vehicle: Bs360Vehicle
  match?: AcensureCertificateMatch | null
  policyNumber: string
  orgContextHeaders?: Record<string, string>
  onBack: () => void
  onCreated: (claim: RegisteredClaim) => void
}

/**
 * Step 2: prefilled "Log new claim" form.
 * react-hook-form holds the fields (like $_POST). zod runs the checks before submit.
 */
export function Bs360LogClaimForm({
  vehicle,
  match,
  policyNumber,
  orgContextHeaders,
  onBack,
  onCreated,
}: Bs360LogClaimFormProps) {
  const { user } = UseAuth()
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const today = todayInNairobi()
  const lossWindow = bs360LossDateBounds({
    coverFrom: vehicle.coverFrom,
    coverTo: vehicle.coverTo,
    today,
  })
  const lockClaimant = shouldLockPrefill(vehicle.insuredName)
  const lockEmail = shouldLockPrefill(vehicle.clientEmail, 'email')

  const schema = useMemo(
    () => makeBs360RegisterSchema({ coverFrom: vehicle.coverFrom, coverTo: vehicle.coverTo }),
    [vehicle.coverFrom, vehicle.coverTo],
  )

  const form = useForm<Bs360RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: initialBs360RegisterValues(vehicle, user?.name),
  })

  // Checklist choices live outside react-hook-form because files are not JSON fields.
  const [documentChoices, setDocumentChoices] = useState<Record<number, Bs360DocumentChoice>>(
    () => initialBs360DocumentChoices(vehicle.documents),
  )
  const [documentFiles, setDocumentFiles] = useState<Record<number, File | null>>({})

  const values = useWatch({ control: form.control }) as Bs360RegisterValues
  const words = countWords(values.loss_desc ?? '')

  const onRegistered = (response: SubmitResponse) => {
    ShowToast.success(response.message || 'Claim registered')
    onCreated(normalizeRegisteredClaim(response))
  }

  const registerClaim = UseApiMutation<SubmitResponse, Record<string, unknown>>({
    url: CLAIMS_API.bs360Claims,
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: onRegistered,
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  // Separate mutation so FormData is sent as multipart, matching other claim uploads.
  const registerClaimFiles = UseApiMutation<SubmitResponse, FormData>({
    url: CLAIMS_API.bs360Claims,
    method: EMETHODS.POST,
    config: {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(orgContextHeaders ?? {}),
      },
    },
    mutationOptions: {
      onSuccess: onRegistered,
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const isRegistering = registerClaim.isPending || registerClaimFiles.isPending

  useActionWaitHold('claims-bs360-register', isRegistering, {
    detail: 'Registering the claim with BrokerSuite360.',
  })

  const onSubmit = (submitted: Bs360RegisterValues) => {
    const missingAttach = vehicle.documents.some((document) => {
      if (document.preselected) return false
      return (documentChoices[document.id] ?? 'later') === 'attach' && !documentFiles[document.id]
    })
    if (missingAttach) {
      ShowToast.error('Attach a file for every document marked Attach now, or choose Supply later.')
      return
    }

    const documents = bs360DocumentSelection({
      documents: vehicle.documents,
      choices: documentChoices,
      files: documentFiles,
    })
    const payloadInput = {
      values: submitted,
      vehicle,
      match,
      policyNumber,
      documents,
    }

    // Axios sends FormData as multipart. JSON stays on the no-file path.
    if (Object.keys(documents.files).length > 0) {
      registerClaimFiles.mutate(buildBs360RegisterFormData(payloadInput))
      return
    }

    registerClaim.mutate(buildBs360RegisterPayload(payloadInput))
  }

  const vehicleLabel = [vehicle.make, vehicle.model].filter(Boolean).join(' · ') || 'Vehicle on this policy'
  const notifyMin = values.loss_date || lossWindow?.min

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link to={EROUTES.CLAIMS} className="hover:underline">Dashboard</Link>
          {' / '}
          <Link to={EROUTES.CLAIMS_LIST} className="hover:underline">Claims</Link>
          {' / '}
          <span className="font-semibold text-foreground">Log new claim</span>
        </nav>
        <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onBack}>
          <ArrowLeft className="size-3.5" />
          Back to search
        </Button>
      </div>

      <ClaimHeroShell>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
          Motor claim · BrokerSuite360
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight">
          Log new <span className="text-red-400">claim</span>
        </h2>
        <p className="mt-1 text-sm text-white/60">
          {vehicle.policyNumber ?? policyNumber}
          {vehicle.underwriter ? ` · ${vehicle.underwriter}` : ''}
          {vehicle.registrationNo ? ` · ${vehicle.registrationNo}` : ''}
        </p>
      </ClaimHeroShell>

      <div className="grid gap-5 lg:grid-cols-3">
        <form
          className="min-w-0 lg:col-span-2"
          onSubmit={form.handleSubmit(onSubmit, () => ShowToast.error('Fix the highlighted fields'))}
          noValidate
        >
          <div className="flex flex-col gap-4">
            <ClaimSurface>
              <h3 className="mb-4 text-base font-bold">Parties</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0">
                  <ReuseableInput
                    control={form.control}
                    name="claimant"
                    label="Claimant"
                    className={claimFieldClass}
                    required
                    disabled={lockClaimant}
                  />
                  {lockClaimant ? (
                    <p className="mt-1 text-xs text-muted-foreground">Pre-filled from BrokerSuite360</p>
                  ) : null}
                </div>
                <div className="min-w-0">
                  <ReuseableInput
                    control={form.control}
                    name="clientemail"
                    label="Client email"
                    type="email"
                    className={claimFieldClass}
                    required
                    disabled={lockEmail}
                  />
                  {lockEmail ? (
                    <p className="mt-1 text-xs text-muted-foreground">Pre-filled from BrokerSuite360</p>
                  ) : null}
                </div>
                <div className="min-w-0 md:col-span-2">
                  <ReuseableInput
                    control={form.control}
                    name="reported_by"
                    label="Reported by"
                    className={claimFieldClass}
                    required
                  />
                </div>
              </div>
            </ClaimSurface>

            <ClaimSurface>
              <h3 className="mb-4 text-base font-bold">Claim type</h3>
              <Label>
                Type<span className="ml-0.5 text-red-500">*</span>
              </Label>
              <Controller
                control={form.control}
                name="claim_type_id"
                render={({ field }) => (
                  <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {vehicle.claimTypes.map((type) => {
                      const Icon = TYPE_ICONS[claimTypeIconKey(type.name)]
                      const selected = field.value === String(type.id)
                      return (
                        <button
                          key={type.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => field.onChange(String(type.id))}
                          className={cn(
                            'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center text-sm font-medium transition',
                            selected
                              ? 'border-[#C20C0C] bg-red-50 text-[#C20C0C] ring-1 ring-[#C20C0C]'
                              : 'border-border bg-background hover:border-foreground/30',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-8 items-center justify-center rounded-full',
                              selected ? 'bg-[#C20C0C] text-white' : 'bg-muted text-muted-foreground',
                            )}
                          >
                            <Icon className="size-4" />
                          </span>
                          {type.name}
                        </button>
                      )
                    })}
                  </div>
                )}
              />
              {form.formState.errors.claim_type_id ? (
                <p className="mt-1 text-sm text-red-500">{form.formState.errors.claim_type_id.message}</p>
              ) : null}
            </ClaimSurface>

            <ClaimSurface>
              <h3 className="mb-1 text-base font-bold">Loss & dates</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                {vehicle.coverFrom && vehicle.coverTo
                  ? `Must fall within cover: ${formatDayMonthYear(vehicle.coverFrom)} – ${formatDayMonthYear(vehicle.coverTo)}`
                  : 'Must fall within the cover period'}
              </p>
              {!lossWindow ? (
                <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                  This cover has no date window for a claim.
                </p>
              ) : null}
              <div className="grid gap-4 md:grid-cols-2">
                <ReuseableInput
                  control={form.control}
                  name="loss_date"
                  label="Date of loss"
                  type="date"
                  min={lossWindow?.min}
                  max={lossWindow?.max}
                  className={claimFieldClass}
                  required
                  disabled={!lossWindow}
                />
                <ReuseableInput
                  control={form.control}
                  name="date_notify_broker"
                  label="Date notified to broker"
                  type="date"
                  min={notifyMin}
                  className={claimFieldClass}
                  required
                />
              </div>
              <div className="mt-4 flex flex-col gap-1">
                <Label htmlFor="bs360-loss-desc">Description<span className="ml-0.5 text-red-500">*</span></Label>
                <Textarea
                  id="bs360-loss-desc"
                  rows={5}
                  className="rounded-xl border border-border/70"
                  {...form.register('loss_desc')}
                />
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Sent to BrokerSuite360 as the loss description</span>
                  <span className={words > CLAIM_NOTE_WORD_LIMIT ? 'text-red-600' : 'text-muted-foreground'}>
                    {words} / {CLAIM_NOTE_WORD_LIMIT} words
                  </span>
                </div>
                {form.formState.errors.loss_desc ? (
                  <p className="text-sm text-red-500">{form.formState.errors.loss_desc.message}</p>
                ) : null}
              </div>
            </ClaimSurface>

            <Bs360DocumentChecklist
              documents={vehicle.documents}
              choices={documentChoices}
              files={documentFiles}
              onChoice={(id, choice) => setDocumentChoices((current) => ({ ...current, [id]: choice }))}
              onFile={(id, file) => setDocumentFiles((current) => ({ ...current, [id]: file }))}
            />

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" className="rounded-full" onClick={onBack} disabled={isRegistering}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-full bg-[#C20C0C] px-6 hover:bg-[#a00a0a]"
                disabled={isRegistering || !lossWindow}
              >
                {isRegistering ? 'Registering…' : 'Register claim'}
              </Button>
            </div>
          </div>
        </form>

        <ClaimSurface className="h-fit">
          <h3 className="text-lg font-bold">Cover</h3>
          <p className="text-sm text-muted-foreground">From BrokerSuite360 search.</p>
          <dl className="mt-3">
            <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2.5 text-sm">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Policy</dt>
              <dd className="text-right font-semibold">{vehicle.policyNumber ?? policyNumber}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2.5 text-sm">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Vehicle</dt>
              <dd className="text-right font-semibold">
                <span className="rounded-md border-2 border-foreground/80 px-1.5 font-mono text-xs font-bold">
                  {vehicle.registrationNo}
                </span>
                <span className="mt-1 block text-xs font-normal text-muted-foreground">{vehicleLabel}</span>
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2.5 text-sm">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Insured</dt>
              <dd className="text-right font-semibold">{vehicle.insuredName ?? '—'}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Cover</dt>
              <dd className="text-right font-semibold">
                {formatDayMonthYear(vehicle.coverFrom)} – {formatDayMonthYear(vehicle.coverTo)}
              </dd>
            </div>
          </dl>
        </ClaimSurface>
      </div>
    </div>
  )
}
