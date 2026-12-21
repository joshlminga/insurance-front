import { describe, expect, it } from 'vitest'
import {
  buildFinanceHandlerPayload,
  describeMissingField,
  FINANCE_GROUPS,
  normalizeFinanceHandlerSettings,
} from '@/app/admin/finance/finance-settings'

describe('normalizeFinanceHandlerSettings', () => {
  it('reads a configured Acentria Finance location', () => {
    const settings = normalizeFinanceHandlerSettings({
      success: true,
      data: {
        handled_by: 'acentria_finance',
        acentria_finance: {
          url: 'https://finance.example.com',
          api_key_configured: true,
          api_key_preview: '****1234',
          ready: true,
          missing: [],
        },
        posting: { branch: '101', country_iso: 'KEN' },
        payment_methods: { 'M-Pesa': '676' },
        bank_details: { bank_name: 'Test Bank' },
        tls: { cert_path: 'app/certs/finance.crt', key_path: '', cert_password_configured: true },
      },
    })

    expect(settings.handledBy).toBe('acentria_finance')
    expect(settings.url).toBe('https://finance.example.com')
    expect(settings.apiKeyConfigured).toBe(true)
    expect(settings.apiKeyPreview).toBe('****1234')
    expect(settings.ready).toBe(true)
    expect(settings.missing).toEqual([])
    expect(settings.certPasswordConfigured).toBe(true)
    expect(settings.profile.posting.branch).toBe('101')
    expect(settings.profile.posting.invoice_type).toBe('')
    expect(settings.profile.payment_methods['M-Pesa']).toBe('676')
    expect(settings.profile.bank_details.bank_name).toBe('Test Bank')
    expect(settings.profile.tls.cert_path).toBe('app/certs/finance.crt')
    // The key password is never returned, so the form starts blank.
    expect(settings.profile.tls.cert_password).toBe('')
  })

  it('defaults to Acensure with empty groups when nothing is saved', () => {
    const settings = normalizeFinanceHandlerSettings(undefined)

    expect(settings.handledBy).toBe('acensure')
    expect(settings.url).toBe('')
    expect(settings.apiKeyConfigured).toBe(false)
    expect(settings.ready).toBe(false)
    expect(settings.missing).toEqual([])

    for (const group of FINANCE_GROUPS) {
      for (const field of group.fields) {
        expect(settings.profile[group.key][field.key]).toBe('')
      }
    }
  })

  it('keeps the list of missing required values', () => {
    const settings = normalizeFinanceHandlerSettings({
      data: { handled_by: 'acentria_finance', acentria_finance: { missing: ['url', 'posting.branch'] } },
    })

    expect(settings.missing).toEqual(['url', 'posting.branch'])
  })
})

describe('describeMissingField', () => {
  it('labels connection and group fields', () => {
    expect(describeMissingField('url')).toBe('Finance URL')
    expect(describeMissingField('api_key')).toBe('API key')
    expect(describeMissingField('posting.branch')).toBe('Posting codes: Branch')
    expect(describeMissingField('receipt.bank_account')).toBe('Receipts: Bank account')
    expect(describeMissingField('accounting.channel_code')).toBe('Accounting codes: Channel code')
  })

  it('falls back to the raw path for unknown fields', () => {
    expect(describeMissingField('mystery.field')).toBe('mystery.field')
  })
})

describe('buildFinanceHandlerPayload', () => {
  it('sends URL, key and groups only for Acentria Finance', () => {
    const empty = normalizeFinanceHandlerSettings(undefined).profile

    expect(buildFinanceHandlerPayload('acensure', 'https://x.test', 'key', empty)).toEqual({ handled_by: 'acensure' })

    const payload = buildFinanceHandlerPayload('acentria_finance', ' https://x.test ', ' key ')
    expect(payload).toEqual({ handled_by: 'acentria_finance', url: 'https://x.test', api_key: 'key' })
  })

  it('omits a blank key so the saved key is kept', () => {
    expect(buildFinanceHandlerPayload('acentria_finance', '', '  ')).toEqual({ handled_by: 'acentria_finance' })
  })

  it('sends trimmed group values and leaves a blank key password out', () => {
    const profile = normalizeFinanceHandlerSettings(undefined).profile
    profile.posting.branch = ' 101 '
    profile.receipt.bank_account = '00101011'

    const payload = buildFinanceHandlerPayload('acentria_finance', '', '', profile)

    expect(payload.posting?.branch).toBe('101')
    expect(payload.receipt?.bank_account).toBe('00101011')
    // Blank optional values are sent as '' so the backend clears them.
    expect(payload.bank_details?.bank_name).toBe('')
    expect(payload.tls).not.toHaveProperty('cert_password')

    profile.tls.cert_password = 'secret'
    expect(buildFinanceHandlerPayload('acentria_finance', '', '', profile).tls?.cert_password).toBe('secret')
  })

  it('reads the settings source and maps every field to its env variable', () => {
    expect(normalizeFinanceHandlerSettings({ data: { source: 'env' } }).source).toBe('env')
    expect(normalizeFinanceHandlerSettings({ data: {} }).source).toBe('backend')

    const accounting = FINANCE_GROUPS.find((group) => group.key === 'accounting')
    expect(accounting?.fields.find((field) => field.key === 'channel_code')?.envName).toBe('FINANCE_CHANNEL_CODE')
    expect(accounting?.fields.map((field) => field.key)).toContain('credit_item_description')

    const bank = FINANCE_GROUPS.find((group) => group.key === 'bank_details')
    expect(bank?.fields.find((field) => field.key === 'branch')?.envName).toBe('FINANCE_CASH_BANK_BRANCH')

    const missingEnvName = FINANCE_GROUPS.flatMap((group) => group.fields).filter((field) => !field.envName)
    expect(missingEnvName).toEqual([])
  })
})
