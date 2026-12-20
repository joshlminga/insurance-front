import apiClient from '@/lib/api-client'
import type { SubmitResponse } from '@/types/types'

export const FINANCE_CUSTOMER_URLS = {
  status: (purchaseId: string | number) => `purchase/motor/${purchaseId}/finance-customer`,
  confirm: (purchaseId: string | number) => `purchase/motor/${purchaseId}/finance-customer`,
  customerKyc: (purchaseId: string | number, alternative = false) =>
    `${alternative ? 'alternative/' : ''}purchase/motor/${purchaseId}/customer-kyc`,
} as const

export type FinanceCustomerSummary = {
  name: string | null
  email: string | null
  phone: string | null
  tax_pin: string | null
  id_type: string | null
  id_number: string | null
}

export type FinanceCustomerStatus = {
  required: boolean
  confirmed: boolean
  summary: FinanceCustomerSummary | null
}

export type FinanceCustomerContact = {
  name: string
  email: string
  phone: string
}

export type FinanceCustomerPayload =
  | { record_payer_as_customer: true }
  | { record_payer_as_customer: false; name: string; email?: string; phone?: string }

export type CustomerKycPrefill = {
  profile: {
    tax_pin: string | null
    id_type: string | null
    id_number: string | null
    tax_pin_certificate: unknown
    id_certificate: unknown
  } | null
  locked: boolean
  self_quote: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null

export function normalizeFinanceCustomerSummary(value: unknown): FinanceCustomerSummary | null {
  if (!isRecord(value)) return null

  return {
    name: stringOrNull(value.name),
    email: stringOrNull(value.email),
    phone: stringOrNull(value.phone),
    tax_pin: stringOrNull(value.tax_pin),
    id_type: stringOrNull(value.id_type),
    id_number: stringOrNull(value.id_number),
  }
}

export function normalizeFinanceCustomerStatus(body: unknown): FinanceCustomerStatus {
  const data = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {}

  return {
    required: data.required === true,
    confirmed: data.confirmed === true,
    summary: normalizeFinanceCustomerSummary(data.summary),
  }
}

/** The invoice step must ask before posting invoices. */
export const needsFinanceCustomerConfirmation = (status: FinanceCustomerStatus | null | undefined): boolean =>
  Boolean(status?.required && !status.confirmed)

/** "No" path: name plus one of email or phone (both allowed; blanks dropped). */
export function buildFinanceCustomerPayload(
  recordPayerAsCustomer: boolean,
  contact?: Partial<FinanceCustomerContact>,
): FinanceCustomerPayload {
  if (recordPayerAsCustomer) {
    return { record_payer_as_customer: true }
  }

  const payload: FinanceCustomerPayload = {
    record_payer_as_customer: false,
    name: (contact?.name ?? '').trim(),
  }
  const email = (contact?.email ?? '').trim()
  const phone = (contact?.phone ?? '').trim()
  if (email) payload.email = email
  if (phone) payload.phone = phone

  return payload
}

/** Client-side check for the "No" form; returns an error message or null. */
export function validateFinanceCustomerContact(contact: Partial<FinanceCustomerContact>): string | null {
  if (!(contact.name ?? '').trim()) return 'Enter the customer name.'
  if (!(contact.email ?? '').trim() && !(contact.phone ?? '').trim()) {
    return 'Enter the customer email or phone number.'
  }
  return null
}

/** True when the invoice POST was refused because the Finance customer is not confirmed yet. */
export function isFinanceCustomerRequiredError(error: unknown): boolean {
  const data = isRecord(error) && isRecord(error.response) && isRecord(error.response.data)
    ? error.response.data
    : null
  if (!data) return false
  if (isRecord(data.data) && data.data.finance_customer_required === true) return true
  return isRecord(data.errors) && Array.isArray(data.errors.finance_customer)
}

export function normalizeCustomerKycPrefill(body: unknown): CustomerKycPrefill {
  const data = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {}
  const profile = isRecord(data.profile) ? data.profile : null

  return {
    profile: profile
      ? {
          tax_pin: stringOrNull(profile.tax_pin),
          id_type: stringOrNull(profile.id_type),
          id_number: stringOrNull(profile.id_number),
          tax_pin_certificate: profile.tax_pin_certificate ?? null,
          id_certificate: profile.id_certificate ?? null,
        }
      : null,
    locked: data.locked === true,
    self_quote: data.self_quote === true,
  }
}

export async function fetchFinanceCustomerStatus(purchaseId: string | number): Promise<FinanceCustomerStatus> {
  const response = await apiClient.get<SubmitResponse>(FINANCE_CUSTOMER_URLS.status(purchaseId))
  return normalizeFinanceCustomerStatus(response.data)
}

export async function confirmFinanceCustomer(
  purchaseId: string | number,
  payload: FinanceCustomerPayload,
): Promise<FinanceCustomerSummary | null> {
  const response = await apiClient.post<SubmitResponse>(FINANCE_CUSTOMER_URLS.confirm(purchaseId), payload)
  const data = (response.data as { data?: { summary?: unknown } } | undefined)?.data
  return normalizeFinanceCustomerSummary(data?.summary)
}

export async function fetchCustomerKycPrefill(
  purchaseId: string | number,
  alternative = false,
): Promise<CustomerKycPrefill> {
  const response = await apiClient.get<SubmitResponse>(FINANCE_CUSTOMER_URLS.customerKyc(purchaseId, alternative))
  return normalizeCustomerKycPrefill(response.data)
}
