import {
  travelAddDaysIso,
  travelLocalIsoDate,
} from '@/types/form-schema'
import type {
  TravelQuoteDuplicatePayload,
  TravelQuoteDuplicateStartAt,
  TravelQuoteFetchDetail,
  TravelQuoteFetchListRow,
} from '@/types/types'

/** Trip fields agents can change when duplicating a travel quote. */
export type TravelDuplicateTripFields = {
  country_of_departure: string
  country_of_arrival: string
  date_of_departure: string
  date_of_return: string
}

export type TravelDuplicateTripValidation = {
  ok: boolean
  errors: Partial<Record<keyof TravelDuplicateTripFields, string>>
}

/** Normalize taxonomy ids / dates so "1" and 1 compare equal. */
export function normalizeTravelDuplicateTripValue(
  value: string | number | null | undefined
): string {
  if (value == null) {
    return ''
  }
  return String(value).trim()
}

export function travelDuplicateTripFromStartQuote(
  startQuote: TravelQuoteDuplicatePayload['start_quote'] | null | undefined
): TravelDuplicateTripFields {
  return {
    country_of_departure: normalizeTravelDuplicateTripValue(
      startQuote?.country_of_departure
    ),
    country_of_arrival: normalizeTravelDuplicateTripValue(
      startQuote?.country_of_arrival
    ),
    date_of_departure: normalizeTravelDuplicateTripValue(
      startQuote?.date_of_departure
    ),
    date_of_return: normalizeTravelDuplicateTripValue(startQuote?.date_of_return),
  }
}

/**
 * Prefill from the find-list row (dates + names) until detail loads country ids.
 * Country selects need ids; names are kept for selectedOption labels.
 */
export function travelDuplicateTripFromListRow(
  row: TravelQuoteFetchListRow | null | undefined
): TravelDuplicateTripFields {
  return {
    country_of_departure: '',
    country_of_arrival: '',
    date_of_departure: normalizeTravelDuplicateTripValue(
      row?.trip?.date_of_departure
    ),
    date_of_return: normalizeTravelDuplicateTripValue(row?.trip?.date_of_return),
  }
}

export function travelDuplicateTripFromDetail(
  detail: TravelQuoteFetchDetail | null | undefined
): TravelDuplicateTripFields {
  const trip = detail?.trip
  return {
    country_of_departure: normalizeTravelDuplicateTripValue(
      trip?.country_of_departure
    ),
    country_of_arrival: normalizeTravelDuplicateTripValue(trip?.country_of_arrival),
    date_of_departure: normalizeTravelDuplicateTripValue(trip?.date_of_departure),
    date_of_return: normalizeTravelDuplicateTripValue(trip?.date_of_return),
  }
}

export function travelDuplicateTripLabelsFromRow(
  row: TravelQuoteFetchListRow | null | undefined
): { departureName?: string; arrivalName?: string } {
  return {
    departureName: row?.trip?.country_of_departure_name ?? undefined,
    arrivalName: row?.trip?.country_of_arrival_name ?? undefined,
  }
}

export function isTravelDuplicateTripChanged(
  source: TravelDuplicateTripFields,
  edited: TravelDuplicateTripFields
): boolean {
  return (
    normalizeTravelDuplicateTripValue(source.country_of_departure) !==
      normalizeTravelDuplicateTripValue(edited.country_of_departure) ||
    normalizeTravelDuplicateTripValue(source.country_of_arrival) !==
      normalizeTravelDuplicateTripValue(edited.country_of_arrival) ||
    normalizeTravelDuplicateTripValue(source.date_of_departure) !==
      normalizeTravelDuplicateTripValue(edited.date_of_departure) ||
    normalizeTravelDuplicateTripValue(source.date_of_return) !==
      normalizeTravelDuplicateTripValue(edited.date_of_return)
  )
}

/**
 * Trip changes invalidate KYC/Payment jumps — force Rates so cover/premium recalculate.
 * Quote and Rates stay as chosen.
 */
export function resolveTravelDuplicateStartAt(
  chosen: TravelQuoteDuplicateStartAt,
  source: TravelDuplicateTripFields,
  edited: TravelDuplicateTripFields
): TravelQuoteDuplicateStartAt {
  if (!isTravelDuplicateTripChanged(source, edited)) {
    return chosen
  }
  if (chosen === 'kyc' || chosen === 'payment') {
    return 'rates'
  }
  return chosen
}

/** Merge edited trip into duplicate payload and apply stage downgrade when needed. */
export function applyTravelDuplicateTripOverrides(
  payload: TravelQuoteDuplicatePayload,
  edited: TravelDuplicateTripFields
): {
  payload: TravelQuoteDuplicatePayload
  startAt: TravelQuoteDuplicateStartAt
  tripChanged: boolean
} {
  const source = travelDuplicateTripFromStartQuote(payload.start_quote)
  const tripChanged = isTravelDuplicateTripChanged(source, edited)
  const startAt = resolveTravelDuplicateStartAt(payload.start_at, source, edited)

  return {
    tripChanged,
    startAt,
    payload: {
      ...payload,
      start_at: startAt,
      start_quote: {
        ...payload.start_quote,
        country_of_departure: edited.country_of_departure
          ? Number(edited.country_of_departure) || edited.country_of_departure
          : payload.start_quote.country_of_departure,
        country_of_arrival: edited.country_of_arrival
          ? Number(edited.country_of_arrival) || edited.country_of_arrival
          : payload.start_quote.country_of_arrival,
        date_of_departure: edited.date_of_departure,
        date_of_return: edited.date_of_return,
      },
    },
  }
}

/** Same date/country rules as TravelQuotationSchema (trip subset). */
export function validateTravelDuplicateTrip(
  trip: TravelDuplicateTripFields
): TravelDuplicateTripValidation {
  const errors: TravelDuplicateTripValidation['errors'] = {}
  const today = travelLocalIsoDate()

  if (!normalizeTravelDuplicateTripValue(trip.country_of_departure)) {
    errors.country_of_departure = 'Country of departure is required'
  }
  if (!normalizeTravelDuplicateTripValue(trip.country_of_arrival)) {
    errors.country_of_arrival = 'Country of arrival is required'
  }

  const departure = normalizeTravelDuplicateTripValue(trip.date_of_departure)
  const returnDate = normalizeTravelDuplicateTripValue(trip.date_of_return)

  if (!departure) {
    errors.date_of_departure = 'Date of departure is required'
  } else if (departure < today) {
    errors.date_of_departure = 'Date of departure cannot be before today'
  }

  if (!returnDate) {
    errors.date_of_return = 'Date of return is required'
  } else if (departure) {
    const minReturn = travelAddDaysIso(departure, 1)
    if (returnDate < minReturn) {
      errors.date_of_return = 'Date of return must be after departure'
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
  }
}
