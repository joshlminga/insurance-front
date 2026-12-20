import { describe, expect, it } from 'vitest'
import {
  buildFinanceCustomerPayload,
  isFinanceCustomerRequiredError,
  needsFinanceCustomerConfirmation,
  normalizeCustomerKycPrefill,
  normalizeFinanceCustomerStatus,
  validateFinanceCustomerContact,
} from '@/app/admin/finance/finance-customer'

describe('finance customer status', () => {
  it('needs confirmation only when required and not yet confirmed', () => {
    const pending = normalizeFinanceCustomerStatus({ data: { required: true, confirmed: false, summary: null } })
    const done = normalizeFinanceCustomerStatus({ data: { required: true, confirmed: true, summary: { name: 'Jane' } } })
    const notNeeded = normalizeFinanceCustomerStatus({ data: { required: false, confirmed: false } })

    expect(needsFinanceCustomerConfirmation(pending)).toBe(true)
    expect(needsFinanceCustomerConfirmation(done)).toBe(false)
    expect(needsFinanceCustomerConfirmation(notNeeded)).toBe(false)
    expect(done.summary?.name).toBe('Jane')
    expect(needsFinanceCustomerConfirmation(null)).toBe(false)
  })
})

describe('buildFinanceCustomerPayload / validateFinanceCustomerContact', () => {
  it('yes keeps the payer', () => {
    expect(buildFinanceCustomerPayload(true, { name: 'x' })).toEqual({ record_payer_as_customer: true })
  })

  it('no sends name and only the filled contacts', () => {
    expect(buildFinanceCustomerPayload(false, { name: ' Jane ', email: ' jane@example.com ', phone: '' })).toEqual({
      record_payer_as_customer: false,
      name: 'Jane',
      email: 'jane@example.com',
    })
  })

  it('requires a name and one of email or phone', () => {
    expect(validateFinanceCustomerContact({ name: '', email: 'a@b.c' })).toBe('Enter the customer name.')
    expect(validateFinanceCustomerContact({ name: 'Jane' })).toBe('Enter the customer email or phone number.')
    expect(validateFinanceCustomerContact({ name: 'Jane', phone: '0712' })).toBeNull()
  })
})

describe('isFinanceCustomerRequiredError', () => {
  it('detects the invoice gate error', () => {
    expect(isFinanceCustomerRequiredError({ response: { data: { data: { finance_customer_required: true } } } })).toBe(true)
    expect(isFinanceCustomerRequiredError({ response: { data: { errors: { finance_customer: ['x'] } } } })).toBe(true)
    expect(isFinanceCustomerRequiredError({ response: { data: { errors: { email: ['x'] } } } })).toBe(false)
    expect(isFinanceCustomerRequiredError(new Error('boom'))).toBe(false)
  })
})

describe('normalizeCustomerKycPrefill', () => {
  it('reads profile and lock', () => {
    const prefill = normalizeCustomerKycPrefill({
      data: { profile: { tax_pin: 'A123456789B', id_type: 'NationalID', id_number: '123' }, locked: true, self_quote: false },
    })
    expect(prefill.profile?.tax_pin).toBe('A123456789B')
    expect(prefill.locked).toBe(true)
  })

  it('returns no profile for self-quotes', () => {
    expect(normalizeCustomerKycPrefill({ data: { profile: null, locked: false, self_quote: true } }).profile).toBeNull()
  })
})
