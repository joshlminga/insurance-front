import { describe, expect, it } from 'vitest'
import {
  buildFinanceHandlerPayload,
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
          url_fallback: false,
          api_key_configured: true,
          api_key_preview: '****1234',
          ready: true,
        },
      },
    })

    expect(settings).toEqual({
      handledBy: 'acentria_finance',
      url: 'https://finance.example.com',
      urlFallback: false,
      apiKeyConfigured: true,
      apiKeyPreview: '****1234',
      ready: true,
    })
  })

  it('defaults to Acensure with env fallback when nothing is saved', () => {
    const settings = normalizeFinanceHandlerSettings(undefined)

    expect(settings.handledBy).toBe('acensure')
    expect(settings.url).toBe('')
    expect(settings.urlFallback).toBe(true)
    expect(settings.apiKeyConfigured).toBe(false)
    expect(settings.ready).toBe(false)
  })
})

describe('buildFinanceHandlerPayload', () => {
  it('sends URL and key only for Acentria Finance', () => {
    expect(buildFinanceHandlerPayload('acensure', 'https://x.test', 'key')).toEqual({ handled_by: 'acensure' })
    expect(buildFinanceHandlerPayload('acentria_finance', ' https://x.test ', ' key ')).toEqual({
      handled_by: 'acentria_finance',
      url: 'https://x.test',
      api_key: 'key',
    })
  })

  it('omits a blank key so the saved key is kept', () => {
    expect(buildFinanceHandlerPayload('acentria_finance', '', '  ')).toEqual({ handled_by: 'acentria_finance' })
  })
})
