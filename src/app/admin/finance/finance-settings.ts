export const FINANCE_SETTINGS_API = {
  handler: 'finance/settings/handler',
  handlerTest: 'finance/settings/handler/test',
} as const

export const FINANCE_ORG_STORAGE_KEY = 'finance-org-location'

export type FinanceHandledBy = 'acensure' | 'acentria_finance'

export type FinanceHandlerSettings = {
  handledBy: FinanceHandledBy
  /** Location URL; empty when the env fallback is in use. */
  url: string
  urlFallback: boolean
  apiKeyConfigured: boolean
  apiKeyPreview: string | null
  ready: boolean
}

export type FinanceHandlerPayload = {
  handled_by: FinanceHandledBy
  url?: string
  api_key?: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Reads GET/PATCH finance/settings/handler (`{ data: {...} }` or the bare data object). */
export function normalizeFinanceHandlerSettings(body: unknown): FinanceHandlerSettings {
  const record = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {}
  const finance = isRecord(record.acentria_finance) ? record.acentria_finance : {}
  const url = typeof finance.url === 'string' ? finance.url : ''

  return {
    handledBy: record.handled_by === 'acentria_finance' ? 'acentria_finance' : 'acensure',
    url,
    urlFallback: finance.url_fallback === true || url === '',
    apiKeyConfigured: finance.api_key_configured === true,
    apiKeyPreview: typeof finance.api_key_preview === 'string' ? finance.api_key_preview : null,
    ready: finance.ready === true,
  }
}

/**
 * PATCH body. URL and API key are only sent for Acentria Finance; a blank key is left out so the
 * saved key is kept (send `api_key: ''` explicitly to clear it).
 */
export function buildFinanceHandlerPayload(
  handledBy: FinanceHandledBy,
  url: string,
  apiKey: string,
): FinanceHandlerPayload {
  const payload: FinanceHandlerPayload = { handled_by: handledBy }

  if (handledBy === 'acentria_finance') {
    if (url.trim() !== '') payload.url = url.trim()
    if (apiKey.trim() !== '') payload.api_key = apiKey.trim()
  }

  return payload
}
