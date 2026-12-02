import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ReusableSelect, ReuseableInput } from '@/dev/core'
import { cn } from '@/lib/utils'
import {
  CLAIM_NOTE_WORD_LIMIT,
  countWords,
  coverClaimBlockedMessage,
  earliestClaimNotificationDate,
  formatDayMonthYear,
  lossDateBounds,
  todayInNairobi,
  addCalendarDays,
  type ClaimTypeOption,
  type HandlerOption,
  type PolicySnapshot,
} from '@/utils/claims'
import {
  AlertTriangle,
  CarFront,
  Eye,
  Flame,
  Link2,
  Plus,
  ShieldAlert,
  Tag,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form'
import { ClaimSurface, claimFieldClass } from '../claim-ui'
import type { ClaimRegisterValues } from '../claims-schema'
import { HandlerSelect } from './handler-select'
import { claimTypeIconKey, daysBetween, type ClaimTypeIconKey } from './register-helpers'

const TYPE_ICONS: Record<ClaimTypeIconKey, LucideIcon> = {
  accident: CarFront,
  flood: Zap,
  theft: ShieldAlert,
  windscreen: Eye,
  fire: Flame,
  default: Tag,
}

/** Common turnaround choices shown as buttons. A type default outside the list is added as an extra button. */
const TAT_PRESETS = [7, 14, 21, 30]

/** Title row of a lettered card: "A  Parties  Who's claiming and who's handling it". */
function CardTitle({ letter, title, hint }: { letter: string; title: string; hint: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span className="flex size-7 items-center justify-center rounded-lg bg-[#0d1220] text-xs font-bold text-white">
        {letter}
      </span>
      <h3 className="text-base font-bold">{title}</h3>
      <span className="text-sm text-muted-foreground">{hint}</span>
    </div>
  )
}

/** Small grey or green line under a field. */
function Hint({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'good' }) {
  return (
    <p className={cn('mt-1 text-xs', tone === 'good' ? 'text-emerald-700' : 'text-muted-foreground')}>{children}</p>
  )
}

type DetailsStepProps = {
  form: UseFormReturn<ClaimRegisterValues>
  policy: PolicySnapshot
  types: ClaimTypeOption[]
  handlers: HandlerOption[]
  currentUserId?: number
  /** Called when a type chip is clicked; the parent also fills the type's default TAT. */
  onSelectType: (type: ClaimTypeOption) => void
  onAddType: () => void
}

/** Step 1: three cards (Parties, Classification, Loss & dates). The submit buttons live in the footer. */
export function DetailsStep({ form, policy, types, handlers, currentUserId, onSelectType, onAddType }: DetailsStepProps) {
  const errors = form.formState.errors
  const values = useWatch({ control: form.control }) as ClaimRegisterValues
  const today = todayInNairobi()
  const lossWindow = lossDateBounds({ issuedDate: policy.issuedDate, expiryDate: policy.expiryDate, today })
  const noticeMin = earliestClaimNotificationDate(values.loss_date || null, today)
  const organizationLabel = policy.organizationName?.trim() || 'organization'
  const insurerLabel = policy.insurerName?.trim() || 'insurer'
  const words = countWords(values.note ?? '')
  const due = values.notified_to_organization_date && /^\d+$/.test(values.tat_days || '')
    ? addCalendarDays(values.notified_to_organization_date, Number(values.tat_days))
    : null
  const lossOk = Boolean(values.loss_date && lossWindow && values.loss_date >= lossWindow.min && values.loss_date <= lossWindow.max)
  const gapDays = values.loss_date && values.notified_to_organization_date
    ? daysBetween(values.loss_date, values.notified_to_organization_date)
    : null

  const tatDays = [...new Set([...TAT_PRESETS, ...(Number(values.tat_days) >= 1 ? [Number(values.tat_days)] : [])])]
    .sort((a, b) => a - b)
  const vehicleOptions = policy.vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.label }))
  const vehicle = policy.vehicles.find((item) => item.id === values.vehicle_id) ?? policy.vehicles[0]

  return (
    <div className="flex flex-col gap-4">
      {/* A. Parties */}
      <ClaimSurface>
        <CardTitle letter="A" title="Parties" hint="Who's claiming and who's handling it" />
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="min-w-0">
              <ReuseableInput
                control={form.control}
                name="claimant_name"
                label="Claimant"
                className={claimFieldClass}
                required
                disabled
              />
              <Hint><Link2 className="mr-1 inline size-3" />Pre-filled from policy</Hint>
            </div>
            <div className="min-w-0">
              <ReuseableInput
                control={form.control}
                name="claimant_email"
                label="Claimant email"
                type="email"
                className={claimFieldClass}
                required
              />
            </div>
            <div className="min-w-0">
              <ReuseableInput
                control={form.control}
                name="claimant_phone"
                label="Claimant phone"
                className={claimFieldClass}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Controller
              control={form.control}
              name="reported_by_user_id"
              render={({ field }) => (
                <HandlerSelect
                  label="Reported by"
                  value={field.value}
                  onChange={field.onChange}
                  handlers={handlers}
                  currentUserId={currentUserId}
                  error={errors.reported_by_user_id?.message}
                  required
                />
              )}
            />
            <Controller
              control={form.control}
              name="handler_id"
              render={({ field }) => (
                <HandlerSelect
                  label="Handler"
                  value={field.value}
                  onChange={field.onChange}
                  handlers={handlers}
                  currentUserId={currentUserId}
                  showQueue
                  error={errors.handler_id?.message}
                  required
                />
              )}
            />
          </div>
        </div>
      </ClaimSurface>

      {/* B. Classification */}
      <ClaimSurface>
        <CardTitle letter="B" title="Classification" hint="Sets the document checklist and deadline" />
        <div className="flex flex-col gap-4">
          <div>
            <Label>
              Claim type<span className="ml-0.5 text-red-500">*</span>
            </Label>
            <Controller
              control={form.control}
              name="claim_type_id"
              render={({ field }) => (
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {types.map((type) => {
                    const Icon = TYPE_ICONS[claimTypeIconKey(type.name)]
                    const selected = field.value === type.id
                    return (
                      <button
                        key={type.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSelectType(type)}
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
                  <button
                    type="button"
                    onClick={onAddType}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-2 py-3 text-sm font-medium text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-muted">
                      <Plus className="size-4" />
                    </span>
                    New type
                  </button>
                </div>
              )}
            />
            {errors.claim_type_id && <p className="mt-1 text-sm text-red-500">{errors.claim_type_id.message}</p>}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>
                Expected turnaround (TAT)<span className="ml-0.5 text-red-500">*</span>
              </Label>
              <Controller
                control={form.control}
                name="tat_days"
                render={({ field }) => (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {tatDays.map((day) => {
                      const selected = field.value === String(day)
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => field.onChange(String(day))}
                          className={cn(
                            'rounded-xl border px-4 py-2 text-sm font-semibold transition',
                            selected
                              ? 'border-[#0d1220] bg-[#0d1220] text-white'
                              : 'border-border bg-background hover:border-foreground/30',
                          )}
                        >
                          {day} days
                        </button>
                      )
                    })}
                  </div>
                )}
              />
              {errors.tat_days ? (
                <p className="mt-1 text-sm text-red-500">{errors.tat_days.message}</p>
              ) : due ? (
                <Hint>Expected by <span className="font-bold text-foreground">{formatDayMonthYear(due)}</span></Hint>
              ) : null}
            </div>
            <div>
              <ReuseableInput
                control={form.control}
                name="claimed_amount"
                label="Claimed amount in KES (optional)"
                thousandsSeparator
                min="0"
                step="0.01"
                className={claimFieldClass}
              />
              <Hint>Estimate; the assessor will confirm.</Hint>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ReusableSelect
              control={form.control}
              name="category"
              label="Category"
              options={[{ value: 'general', label: 'General' }]}
              disabled
            />
            {vehicleOptions.length > 1 ? (
              <ReusableSelect
                control={form.control}
                name="vehicle_id"
                label="Vehicle"
                placeholder="Select a vehicle"
                options={vehicleOptions}
                required
              />
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label>Vehicle<span className="ml-0.5 text-red-500">*</span></Label>
                <div className="flex h-10 items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 text-sm text-muted-foreground">
                  {vehicle?.registrationNumber && (
                    <span className="rounded-md border-2 border-foreground/80 px-1.5 font-mono text-xs font-bold text-foreground">
                      {vehicle.registrationNumber}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {[vehicle?.make, vehicle?.model].filter(Boolean).join(' · ') || 'Vehicle on this policy'}
                  </span>
                  <Link2 className="size-3.5 shrink-0" />
                </div>
              </div>
            )}
          </div>
        </div>
      </ClaimSurface>

      {/* C. Loss & dates */}
      <ClaimSurface>
        <CardTitle
          letter="C"
          title="Loss & dates"
          hint={policy.issuedDate && policy.expiryDate
            ? `Must fall within cover: ${formatDayMonthYear(policy.issuedDate)} – ${formatDayMonthYear(policy.expiryDate)}`
            : 'Must fall within the cover period'}
        />
        {!lossWindow && (
          <p className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {coverClaimBlockedMessage({ issuedDate: policy.issuedDate, expiryDate: policy.expiryDate, today })}
          </p>
        )}
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="min-w-0">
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
              {lossOk && !errors.loss_date && <Hint tone="good">Within cover period</Hint>}
            </div>
            <div className="min-w-0">
              <ReuseableInput
                control={form.control}
                name="notified_to_organization_date"
                label={`Notified to ${organizationLabel}`}
                type="date"
                min={noticeMin}
                className={claimFieldClass}
                required
              />
              {gapDays !== null && gapDays >= 0 && !errors.notified_to_organization_date && (
                <Hint>{gapDays} {gapDays === 1 ? 'day' : 'days'} after loss</Hint>
              )}
            </div>
            <div className="min-w-0">
              <ReuseableInput
                control={form.control}
                name="notified_to_insurer_date"
                label={`Notified to ${insurerLabel}`}
                type="date"
                min={values.notified_to_organization_date && values.notified_to_organization_date > noticeMin
                  ? values.notified_to_organization_date
                  : noticeMin}
                className={claimFieldClass}
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Label htmlFor="claim-note">Note</Label>
            <Textarea
              id="claim-note"
              rows={5}
              className="rounded-xl border border-border/70"
              {...form.register('note')}
            />
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Visible to handler and assessor</span>
              <span className={words > CLAIM_NOTE_WORD_LIMIT ? 'text-red-600' : 'text-muted-foreground'}>
                {words} / {CLAIM_NOTE_WORD_LIMIT} words
              </span>
            </div>
            {errors.note && <p className="text-sm text-red-500">{errors.note.message}</p>}
          </div>
        </div>
      </ClaimSurface>
    </div>
  )
}
