import { describe, expect, it } from 'vitest'
import {
  buildFinanceManualSyncActions,
  buildFinanceManualSyncUrl,
  canShowFinanceManualSync,
  FINANCE_MANUAL_SYNC_LABEL,
} from '@/app/admin/finance/finance-manual-sync'
import { SUPER_ADMIN_ROLE } from '@/auth/constants'
import type { Abilities } from '@/auth/types'

function abilities(partial: Partial<Abilities> = {}): Abilities {
  return {
    is_general: false,
    roles: [],
    permissions: [],
    modules: [],
    scopes: [],
    ...partial,
  }
}

describe('canShowFinanceManualSync / buildFinanceManualSyncActions', () => {
  it('super admin sees and builds the Sync with Finance action', () => {
    const superAdmin = abilities({ roles: [SUPER_ADMIN_ROLE] })

    expect(canShowFinanceManualSync(superAdmin)).toBe(true)

    const actions = buildFinanceManualSyncActions(
      canShowFinanceManualSync(superAdmin),
      () => undefined,
    )
    expect(actions).toHaveLength(1)
    expect(actions[0]?.label).toBe(FINANCE_MANUAL_SYNC_LABEL)
  })

  it('non super admin does not get the Sync with Finance action', () => {
    const orgAdmin = abilities({ roles: ['admin'] })

    expect(canShowFinanceManualSync(orgAdmin)).toBe(false)
    expect(
      buildFinanceManualSyncActions(
        canShowFinanceManualSync(orgAdmin),
        () => undefined,
      ),
    ).toEqual([])
  })
})

describe('buildFinanceManualSyncUrl', () => {
  it('maps motor invoice report rows to finance/invoices/{id}/sync using row.id', () => {
    expect(buildFinanceManualSyncUrl('invoice', { id: 42, invoice_id: 99 })).toBe(
      'finance/invoices/42/sync',
    )
  })

  it('maps receipt rows to finance/receipts/{id}/sync using row.id', () => {
    expect(
      buildFinanceManualSyncUrl('receipt', { id: 8, invoice_id: 42 }),
    ).toBe('finance/receipts/8/sync')
  })

  it('maps Per Invoice rows to invoice sync using invoice_id then id', () => {
    expect(
      buildFinanceManualSyncUrl('invoice-transaction', {
        id: 1,
        invoice_id: 77,
      }),
    ).toBe('finance/invoices/77/sync')
    expect(
      buildFinanceManualSyncUrl('invoice-transaction', { id: 5 }),
    ).toBe('finance/invoices/5/sync')
  })

  it('maps Per Purchase rows to purchase sync using purchase_id then id', () => {
    expect(
      buildFinanceManualSyncUrl('purchase-transaction', {
        id: 2,
        purchase_id: 15,
      }),
    ).toBe('finance/purchases/15/sync')
    expect(
      buildFinanceManualSyncUrl('purchase-transaction', { id: 9 }),
    ).toBe('finance/purchases/9/sync')
  })

  it('returns null when the row has no usable id', () => {
    expect(buildFinanceManualSyncUrl('invoice', {})).toBeNull()
    expect(buildFinanceManualSyncUrl('receipt', { id: null })).toBeNull()
  })
})
