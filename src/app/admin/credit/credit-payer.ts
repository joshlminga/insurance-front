import { CREDIT_URLS } from "@/app/admin/credit/credit-query"
import apiClient from "@/lib/api-client"
import type { SubmitResponse } from "@/types/types"

/** One person who can be named as the credit payer on an invoice. */
export type CreditPayerIdentity = {
  user_id: number | null
  organization_location_id: number | null
  name: string | null
  assigned?: boolean
}

/** GET /credit/invoices/{id}/payer response body. */
export type CreditPayerSnapshot = {
  invoice_id: number
  processor: CreditPayerIdentity
  payer: CreditPayerIdentity
  matches_authenticated_user: boolean
  can_assign: boolean
}

export type CreditPayerOption = {
  user_id: number
  user?: {
    id?: number
    name?: string | null
    email?: string | null
  }
}

/**
 * Decide what checkout should do after loading the invoice credit payer.
 * - pay: logged-in user already matches the payer
 * - handoff: mismatch, but this user may take over or assign someone else
 * - blocked: mismatch and no assign permission
 */
export function creditPayerHandoffDecision(
  snapshot: Pick<CreditPayerSnapshot, "matches_authenticated_user" | "can_assign">
): "pay" | "handoff" | "blocked" {
  if (snapshot.matches_authenticated_user) {
    return "pay"
  }

  if (snapshot.can_assign) {
    return "handoff"
  }

  return "blocked"
}

export async function fetchCreditInvoicePayer(
  invoiceId: string
): Promise<CreditPayerSnapshot> {
  const response = await apiClient.get<SubmitResponse>(
    CREDIT_URLS.invoicePayer(invoiceId)
  )
  return response.data?.data as CreditPayerSnapshot
}

export async function fetchCreditPayerOptions(
  invoiceId: string
): Promise<CreditPayerOption[]> {
  const response = await apiClient.get<SubmitResponse>(
    CREDIT_URLS.invoicePayerOptions(invoiceId),
    { params: { per_page: 100 } }
  )
  const rows = response.data?.data
  return Array.isArray(rows) ? (rows as CreditPayerOption[]) : []
}

/** PATCH payer. Does not debit a wallet. */
export async function assignCreditInvoicePayer(
  invoiceId: string,
  userId: number
): Promise<CreditPayerSnapshot> {
  const response = await apiClient.patch<SubmitResponse>(
    CREDIT_URLS.invoicePayer(invoiceId),
    { user_id: userId }
  )
  return response.data?.data as CreditPayerSnapshot
}

/**
 * Load payer state before paying. If the GET fails, fall back to pay so the
 * existing credit endpoint still returns its own validation error.
 */
export async function resolveCreditCheckoutGate(invoiceId: string): Promise<
  | { kind: "pay" }
  | { kind: "handoff"; snapshot: CreditPayerSnapshot }
  | { kind: "blocked"; message: string }
> {
  try {
    const snapshot = await fetchCreditInvoicePayer(invoiceId)
    const decision = creditPayerHandoffDecision(snapshot)

    if (decision === "handoff") {
      return { kind: "handoff", snapshot }
    }

    if (decision === "blocked") {
      const payerName = snapshot.payer.name || "the quote processor"
      return {
        kind: "blocked",
        message: `Only ${payerName} can pay this invoice with credit.`,
      }
    }

    return { kind: "pay" }
  } catch {
    return { kind: "pay" }
  }
}
