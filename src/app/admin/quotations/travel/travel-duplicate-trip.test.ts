import { describe, expect, it, vi } from 'vitest'
import type { TravelQuoteDuplicatePayload } from '@/types/types'
import {
  applyTravelDuplicateTripOverrides,
  isTravelDuplicateTripChanged,
  resolveTravelDuplicateStartAt,
  travelDuplicateTripFromDetail,
  travelDuplicateTripFromStartQuote,
  validateTravelDuplicateTrip,
  type TravelDuplicateTripFields,
} from './travel-duplicate-trip'

const baseTrip = (): TravelDuplicateTripFields => ({
  country_of_departure: '1',
  country_of_arrival: '2',
  date_of_departure: '2099-06-01',
  date_of_return: '2099-06-10',
})

function payload(
  startAt: TravelQuoteDuplicatePayload['start_at']
): TravelQuoteDuplicatePayload {
  return {
    source_quote_session_id: 15,
    start_at: startAt,
    start_quote: {
      country_of_departure: 1,
      country_of_arrival: 2,
      date_of_departure: '2099-06-01',
      date_of_return: '2099-06-10',
    },
  }
}

describe('travel-duplicate-trip', () => {
  it('treats numeric and string country ids as the same trip', () => {
    const fromQuote = travelDuplicateTripFromStartQuote({
      country_of_departure: 1,
      country_of_arrival: 2,
      date_of_departure: '2099-06-01',
      date_of_return: '2099-06-10',
    })

    expect(isTravelDuplicateTripChanged(fromQuote, baseTrip())).toBe(false)
  })

  it('detects country or date edits', () => {
    expect(
      isTravelDuplicateTripChanged(baseTrip(), {
        ...baseTrip(),
        country_of_arrival: '99',
      })
    ).toBe(true)

    expect(
      isTravelDuplicateTripChanged(baseTrip(), {
        ...baseTrip(),
        date_of_departure: '2099-07-01',
      })
    ).toBe(true)
  })

  it('keeps chosen stage when trip is unchanged', () => {
    expect(resolveTravelDuplicateStartAt('kyc', baseTrip(), baseTrip())).toBe('kyc')
    expect(resolveTravelDuplicateStartAt('payment', baseTrip(), baseTrip())).toBe(
      'payment'
    )
  })

  it('forces rates when trip changes and stage was kyc or payment', () => {
    const edited = { ...baseTrip(), date_of_return: '2099-06-15' }
    expect(resolveTravelDuplicateStartAt('kyc', baseTrip(), edited)).toBe('rates')
    expect(resolveTravelDuplicateStartAt('payment', baseTrip(), edited)).toBe('rates')
  })

  it('keeps quote and rates when trip changes', () => {
    const edited = { ...baseTrip(), country_of_departure: '44' }
    expect(resolveTravelDuplicateStartAt('quote', baseTrip(), edited)).toBe('quote')
    expect(resolveTravelDuplicateStartAt('rates', baseTrip(), edited)).toBe('rates')
  })

  it('merges trip overrides into the duplicate payload and downgrades stage', () => {
    const edited = {
      country_of_departure: '10',
      country_of_arrival: '20',
      date_of_departure: '2099-08-01',
      date_of_return: '2099-08-12',
    }

    const result = applyTravelDuplicateTripOverrides(payload('kyc'), edited)

    expect(result.tripChanged).toBe(true)
    expect(result.startAt).toBe('rates')
    expect(result.payload.start_at).toBe('rates')
    expect(result.payload.start_quote.country_of_departure).toBe(10)
    expect(result.payload.start_quote.country_of_arrival).toBe(20)
    expect(result.payload.start_quote.date_of_departure).toBe('2099-08-01')
    expect(result.payload.start_quote.date_of_return).toBe('2099-08-12')
  })

  it('maps detail trip ids into editor fields', () => {
    expect(
      travelDuplicateTripFromDetail({
        trip: {
          country_of_departure: 44,
          country_of_arrival: 80,
          date_of_departure: '2099-01-02',
          date_of_return: '2099-01-09',
        },
      })
    ).toEqual({
      country_of_departure: '44',
      country_of_arrival: '80',
      date_of_departure: '2099-01-02',
      date_of_return: '2099-01-09',
    })
  })

  it('rejects missing countries and past departure dates', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00'))

    const missing = validateTravelDuplicateTrip({
      country_of_departure: '',
      country_of_arrival: '',
      date_of_departure: '',
      date_of_return: '',
    })
    expect(missing.ok).toBe(false)
    expect(missing.errors.country_of_departure).toBeTruthy()
    expect(missing.errors.country_of_arrival).toBeTruthy()
    expect(missing.errors.date_of_departure).toBeTruthy()
    expect(missing.errors.date_of_return).toBeTruthy()

    const past = validateTravelDuplicateTrip({
      ...baseTrip(),
      date_of_departure: '2020-01-01',
      date_of_return: '2020-01-10',
    })
    expect(past.ok).toBe(false)
    expect(past.errors.date_of_departure).toMatch(/before today/i)

    const badReturn = validateTravelDuplicateTrip({
      ...baseTrip(),
      date_of_departure: '2099-06-10',
      date_of_return: '2099-06-10',
    })
    expect(badReturn.ok).toBe(false)
    expect(badReturn.errors.date_of_return).toMatch(/after departure/i)

    const ok = validateTravelDuplicateTrip(baseTrip())
    expect(ok.ok).toBe(true)

    vi.useRealTimers()
  })
})
