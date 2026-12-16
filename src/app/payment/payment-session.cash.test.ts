import { beforeEach, describe, expect, it } from 'vitest'
import { EROUTES } from '@/utils/enums'
import { getPaymentStatusPath, storePaymentStatusSession } from '@/app/payment/payment-session'

describe('payment session — cash flow', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('sends customers to the cash pending page', () => {
    storePaymentStatusSession({ flow: 'motor', invoiceId: '12' })
    expect(getPaymentStatusPath('cash', 'pending')).toBe(EROUTES.PAYMENT_CASH_PENDING)
  })

  it('sends admins to the dashboard cash success page', () => {
    storePaymentStatusSession({ flow: 'admin', invoiceId: '12' })
    expect(getPaymentStatusPath('cash', 'success')).toBe(EROUTES.ADMIN_PAYMENT_CASH_SUCCESS)
  })
})
