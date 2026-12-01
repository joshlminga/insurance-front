import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { ReusableSingleSelectApiInput } from '@/dev/core'
import {
  travelAddDaysIso,
  travelLocalIsoDate,
} from '@/types/form-schema'
import type {
  TravelQuoteDuplicateStartAt,
  TravelQuoteFetchListRow,
} from '@/types/types'
import { useEffect, useMemo, useState } from 'react'
import {
  type TravelDuplicateTripFields,
  travelDuplicateTripFromListRow,
  travelDuplicateTripLabelsFromRow,
  validateTravelDuplicateTrip,
} from './travel-duplicate-trip'

type TravelDuplicateDialogProps = {
  row: TravelQuoteFetchListRow | null
  /** Country ids + dates once GET detail returns (overrides list-row prefill). */
  tripPrefill: TravelDuplicateTripFields | null
  startAt: TravelQuoteDuplicateStartAt
  onStartAtChange: (value: TravelQuoteDuplicateStartAt) => void
  loadingTrip?: boolean
  submitting?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (trip: TravelDuplicateTripFields) => void
}

const STAGE_OPTIONS: Array<[TravelQuoteDuplicateStartAt, string]> = [
  ['quote', 'Quote intake only'],
  ['rates', 'Rates / cover selection'],
  ['kyc', 'KYC (includes rates)'],
  ['payment', 'Payment (includes KYC)'],
]

/**
 * Duplicate confirmation: pick continue stage + confirm/edit trip countries and dates.
 * Changing trip forces KYC/Payment down to Rates after confirm (handled by parent helper).
 */
export function TravelDuplicateDialog({
  row,
  tripPrefill,
  startAt,
  onStartAtChange,
  loadingTrip = false,
  submitting = false,
  onOpenChange,
  onConfirm,
}: TravelDuplicateDialogProps) {
  const open = Boolean(row)
  const [trip, setTrip] = useState<TravelDuplicateTripFields>(() =>
    travelDuplicateTripFromListRow(row)
  )
  const [errors, setErrors] = useState<
    Partial<Record<keyof TravelDuplicateTripFields, string>>
  >({})
  const labels = useMemo(() => travelDuplicateTripLabelsFromRow(row), [row])

  // Reset when a new row opens; then apply detail ids when they arrive.
  useEffect(() => {
    if (!row) {
      return
    }
    setTrip(travelDuplicateTripFromListRow(row))
    setErrors({})
  }, [row])

  useEffect(() => {
    if (!tripPrefill) {
      return
    }
    setTrip(tripPrefill)
  }, [tripPrefill])

  const today = travelLocalIsoDate()
  const minReturn = trip.date_of_departure
    ? travelAddDaysIso(trip.date_of_departure, 1)
    : travelAddDaysIso(today, 1)

  const updateField = <K extends keyof TravelDuplicateTripFields>(
    key: K,
    value: TravelDuplicateTripFields[K]
  ) => {
    setTrip((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) {
        return prev
      }
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleConfirm = () => {
    const result = validateTravelDuplicateTrip(trip)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    onConfirm(trip)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && submitting) {
          return
        }
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Duplicate quotation</DialogTitle>
          <DialogDescription>
            Confirm trip countries and dates, then choose where the new quote should
            start. Prefill comes from {row?.quote_code ?? 'this quote'}. Changing
            countries or dates will move KYC/Payment starts to Rates so premiums
            recalculate.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-1">
          <div className="space-y-3">
            <p className="text-sm font-medium">Trip details</p>
            {loadingTrip ? (
              <p className="text-sm text-muted-foreground">Loading trip details…</p>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <ReusableSingleSelectApiInput
                  url="taxonomies/general/countries"
                  value={trip.country_of_departure}
                  onChange={(value) => updateField('country_of_departure', value)}
                  label="Country of Departure"
                  required
                  placeholder="Select departure country..."
                  selectedOption={
                    trip.country_of_departure && labels.departureName
                      ? {
                          value: trip.country_of_departure,
                          label: labels.departureName,
                        }
                      : undefined
                  }
                />
                {errors.country_of_departure ? (
                  <p className="text-xs text-red-600">{errors.country_of_departure}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <ReusableSingleSelectApiInput
                  url="taxonomies/general/countries"
                  value={trip.country_of_arrival}
                  onChange={(value) => updateField('country_of_arrival', value)}
                  label="Country of Arrival"
                  required
                  placeholder="Select arrival country..."
                  selectedOption={
                    trip.country_of_arrival && labels.arrivalName
                      ? {
                          value: trip.country_of_arrival,
                          label: labels.arrivalName,
                        }
                      : undefined
                  }
                />
                {errors.country_of_arrival ? (
                  <p className="text-xs text-red-600">{errors.country_of_arrival}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="travel-dup-departure">
                  Date of Departure
                  <span className="ml-1 text-red-500">*</span>
                </Label>
                <Input
                  id="travel-dup-departure"
                  type="date"
                  required
                  min={today}
                  value={trip.date_of_departure}
                  onChange={(event) =>
                    updateField('date_of_departure', event.target.value)
                  }
                  className="h-11 sm:h-10 rounded-[5px] border border-[#ADABAB]"
                  aria-invalid={Boolean(errors.date_of_departure)}
                />
                {errors.date_of_departure ? (
                  <p className="text-xs text-red-600">{errors.date_of_departure}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="travel-dup-return">
                  Date of Return
                  <span className="ml-1 text-red-500">*</span>
                </Label>
                <Input
                  id="travel-dup-return"
                  type="date"
                  required
                  min={minReturn}
                  value={trip.date_of_return}
                  onChange={(event) =>
                    updateField('date_of_return', event.target.value)
                  }
                  className="h-11 sm:h-10 rounded-[5px] border border-[#ADABAB]"
                  aria-invalid={Boolean(errors.date_of_return)}
                />
                {errors.date_of_return ? (
                  <p className="text-xs text-red-600">{errors.date_of_return}</p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium">Continue at</p>
            <RadioGroup
              value={startAt}
              onValueChange={(value) =>
                onStartAtChange(value as TravelQuoteDuplicateStartAt)
              }
              className="gap-3"
            >
              {STAGE_OPTIONS.map(([value, label]) => (
                <div key={value} className="flex items-center gap-2">
                  <RadioGroupItem value={value} id={`travel-dup-${value}`} />
                  <Label htmlFor={`travel-dup-${value}`}>{label}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={submitting || loadingTrip}
            onClick={handleConfirm}
          >
            {submitting ? 'Continuing…' : 'Continue'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
