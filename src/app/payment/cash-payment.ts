import apiClient from '@/lib/api-client'
import type { SubmitResponse } from '@/types/types'

export type CashPaymentStatus = {
  invoice_id: number
  invoice_number: string
  invoice_status: string
  cash_status?: string | null
  finance_payment_status?: string | null
  finance_outstanding_amount?: string | number | null
  paid: boolean
}

type CashStatusResponse = SubmitResponse & {
  data?: CashPaymentStatus
}

/**
 * Submit cash proof. The invoice stays pending until Finance confirms the payment.
 * FormData is used because we are uploading a file, like a PHP multipart form.
 */
export async function submitMotorCashPayment(payload: {
  invoiceId: string
  proof: File
  paymentReference?: string
}): Promise<CashStatusResponse> {
  const form = new FormData()
  form.append('invoice_id', payload.invoiceId)
  form.append('payment_proof_receipt', payload.proof)
  if (payload.paymentReference) {
    form.append('payment_reference', payload.paymentReference)
  }

  const response = await apiClient.post<CashStatusResponse>(
    'purchase/motor/cash-payment',
    form,
    // Axios must send multipart so Laravel can read the uploaded file.
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )

  return response.data
}

/** Ask the API if Finance has marked this cash invoice as paid. */
export async function fetchMotorCashPaymentStatus(
  invoiceId: string,
): Promise<CashPaymentStatus | null> {
  const response = await apiClient.get<CashStatusResponse>(
    `purchase/motor/invoices/${invoiceId}/cash-status`,
  )

  return response.data?.data ?? null
}
