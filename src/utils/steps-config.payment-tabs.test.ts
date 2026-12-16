import { describe, expect, it } from 'vitest'
import { CASH_PAYMENT_ENABLED } from '@/utils/constatnts'
import { customerPaymentTabs, EPAYMENTTABS } from '@/utils/steps-config'

describe('payment tabs cash flag', () => {
  it('includes cash on admin and customer lists when CASH_PAYMENT_ENABLED is true', () => {
    expect(CASH_PAYMENT_ENABLED).toBe(true)
    expect(EPAYMENTTABS.some((tab) => tab.value === 'cash')).toBe(true)
    expect(customerPaymentTabs().some((tab) => tab.value === 'cash')).toBe(true)
  })
})
