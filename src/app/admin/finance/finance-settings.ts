export const FINANCE_SETTINGS_API = {
  handler: 'finance/settings/handler',
  handlerTest: 'finance/settings/handler/test',
} as const

export const FINANCE_ORG_STORAGE_KEY = 'finance-org-location'

export type FinanceHandledBy = 'acensure' | 'acentria_finance'

/** The editable groups of a location's Finance profile (same names the API uses). */
export type FinanceGroupKey = 'posting' | 'accounting' | 'receipt' | 'payment_methods' | 'bank_details' | 'tls'

/** One input in a group form. `required` fields must be saved before the location can sync. */
export type FinanceFieldDef = {
  key: string
  label: string
  placeholder?: string
  required?: boolean
  /** The .env variable this field replaces (used when the API runs with FINANCE_USE_BACKEND=false). */
  envName?: string
  /** Write-only value (shown as a password input, never returned by the API). */
  secret?: boolean
}

export type FinanceGroupDef = {
  key: FinanceGroupKey
  title: string
  description: string
  fields: FinanceFieldDef[]
}

/**
 * Drives the whole settings form: add a field here and it is rendered, saved and shown in the
 * "missing" banner. Payment-method keys must match the backend PaymentMethods values.
 */
export const FINANCE_GROUPS: FinanceGroupDef[] = [
  {
    key: 'posting',
    title: 'Posting codes',
    description: 'Codes sent on every partner, debit note and credit note for this location.',
    fields: [
      { key: 'subsidiary_code', label: 'Subsidiary code', placeholder: 'BROKING', required: true, envName: 'FINANCE_SUBSIDIARY_CODE' },
      { key: 'branch', label: 'Branch', placeholder: '101', required: true, envName: 'FINANCE_BRANCH' },
      { key: 'country_iso', label: 'Country ISO (3 letters)', placeholder: 'KEN', required: true, envName: 'FINANCE_COUNTRY_ISO' },
      { key: 'currency_rate', label: 'Currency rate', placeholder: '1', required: true, envName: 'FINANCE_CURRENCY_RATE' },
      { key: 'invoice_type', label: 'Invoice type', placeholder: 'POL', required: true, envName: 'FINANCE_INVOICE_TYPE' },
      { key: 'created_by', label: 'Created by', placeholder: 'accensure-service', required: true, envName: 'FINANCE_CREATED_BY' },
    ],
  },
  {
    key: 'accounting',
    title: 'Accounting codes',
    description:
      'Values of the old .env variables shown under each field. The payload builders do not read type of business, transaction type, item names or descriptions today (channel code is only a fallback for the partner channel; partner number is only a fallback when no Finance partner is synced yet). They are saved so the settings match the old .env.',
    fields: [
      { key: 'type_of_bus', label: 'Type of business', placeholder: 'GENERAL', envName: 'FINANCE_TYPE_OF_BUS' },
      { key: 'transaction_type', label: 'Transaction type', placeholder: 'PREMIUM', envName: 'FINANCE_TRANSACTION_TYPE' },
      { key: 'channel_code', label: 'Channel code', placeholder: 'CUST', envName: 'FINANCE_CHANNEL_CODE' },
      { key: 'partner_number', label: 'Partner number', placeholder: 'ACE0000001', envName: 'FINANCE_PARTNER_NUMBER' },
      { key: 'debit_item_name', label: 'Debit item name', placeholder: 'PREMIUM_DR', envName: 'FINANCE_DEBIT_ITEM_NAME' },
      { key: 'debit_item_description', label: 'Debit item description', placeholder: 'Premium receivable', envName: 'FINANCE_DEBIT_ITEM_DESCRIPTION' },
      { key: 'credit_item_name', label: 'Credit item name', placeholder: 'PREMIUM_CR', envName: 'FINANCE_CREDIT_ITEM_NAME' },
      { key: 'credit_item_description', label: 'Credit item description', placeholder: 'Premium income', envName: 'FINANCE_CREDIT_ITEM_DESCRIPTION' },
    ],
  },
  {
    key: 'receipt',
    title: 'Receipts',
    description: 'Bank account and collector sent on payment receipts.',
    fields: [
      { key: 'bank_account', label: 'Bank account', placeholder: '00101011', required: true, envName: 'FINANCE_BANK_ACCOUNT' },
      { key: 'collected_by', label: 'Collected by (max 20 characters)', placeholder: 'accensure-service', required: true, envName: 'FINANCE_COLLECTED_BY' },
    ],
  },
  {
    key: 'payment_methods',
    title: 'Payment method codes',
    description: 'Finance code per payment method. Blank uses 676 for M-Pesa and EFT for the rest.',
    fields: [
      { key: 'M-Pesa', label: 'M-Pesa', placeholder: '676', envName: 'FINANCE_PAY_METHOD_MPESA' },
      { key: 'Paystack', label: 'Paystack', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_PAYSTACK' },
      { key: 'Pesapal', label: 'Pesapal', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_PESAPAL' },
      { key: 'PayPal', label: 'PayPal', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_PAYPAL' },
      { key: 'IntaSend', label: 'IntaSend', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_INTASEND' },
      { key: 'DPO', label: 'DPO', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_DPO' },
      { key: 'Credit', label: 'Credit', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_CREDIT' },
      { key: 'Cash', label: 'Cash', placeholder: 'EFT', envName: 'FINANCE_PAY_METHOD_CASH' },
    ],
  },
  {
    key: 'bank_details',
    title: 'Bank payment details',
    description: 'Shown to customers on the cash / bank payment tab at checkout.',
    fields: [
      { key: 'bank_name', label: 'Bank name', envName: 'FINANCE_CASH_BANK_NAME' },
      { key: 'account_name', label: 'Account name', envName: 'FINANCE_CASH_ACCOUNT_NAME' },
      { key: 'account_number', label: 'Account number', envName: 'FINANCE_CASH_ACCOUNT_NUMBER' },
      { key: 'branch', label: 'Bank branch', envName: 'FINANCE_CASH_BANK_BRANCH' },
      { key: 'cheque', label: 'Cheque instructions', envName: 'FINANCE_CASH_CHEQUE' },
      { key: 'swift_code', label: 'SWIFT code', envName: 'FINANCE_CASH_SWIFT' },
      { key: 'eft', label: 'EFT details', envName: 'FINANCE_CASH_EFT' },
      { key: 'office_location', label: 'Office location', envName: 'FINANCE_CASH_OFFICE' },
    ],
  },
  {
    key: 'tls',
    title: 'Client certificate (optional)',
    description: 'Only if Finance requires mTLS. Relative paths are read from the server storage folder.',
    fields: [
      { key: 'cert_path', label: 'Certificate path', placeholder: 'app/certs/finance.crt', envName: 'FINANCE_CERT_PATH' },
      { key: 'key_path', label: 'Private key path', placeholder: 'app/certs/finance.key', envName: 'FINANCE_KEY_PATH' },
      { key: 'cert_password', label: 'Key password', secret: true, envName: 'FINANCE_CERT_PASSWORD' },
    ],
  },
]

/** Field values per group, e.g. `profile.posting.branch`. */
export type FinanceProfile = Record<FinanceGroupKey, Record<string, string>>

export type FinanceHandlerSettings = {
  /** 'env' when the API runs with FINANCE_USE_BACKEND=false: saved values are ignored. */
  source: 'backend' | 'env'
  handledBy: FinanceHandledBy
  url: string
  apiKeyConfigured: boolean
  apiKeyPreview: string | null
  /** Handler is Acentria Finance and every required value is saved. */
  ready: boolean
  /** Required values not saved yet: "url", "api_key" or "group.field". */
  missing: string[]
  profile: FinanceProfile
  certPasswordConfigured: boolean
}

export type FinanceHandlerPayload = {
  handled_by: FinanceHandledBy
  url?: string
  api_key?: string
} & Partial<Record<FinanceGroupKey, Record<string, string>>>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Every field of every group present, as a string ('' when the API has no value). */
function normalizeProfile(record: Record<string, unknown>): FinanceProfile {
  const profile = {} as FinanceProfile

  for (const group of FINANCE_GROUPS) {
    const source = isRecord(record[group.key]) ? (record[group.key] as Record<string, unknown>) : {}
    profile[group.key] = {}

    for (const field of group.fields) {
      const value = source[field.key]
      profile[group.key][field.key] = typeof value === 'string' ? value : ''
    }
  }

  // The password is never returned; the form starts blank.
  profile.tls.cert_password = ''

  return profile
}

/** Reads GET/PATCH finance/settings/handler (`{ data: {...} }` or the bare data object). */
export function normalizeFinanceHandlerSettings(body: unknown): FinanceHandlerSettings {
  const record = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {}
  const finance = isRecord(record.acentria_finance) ? record.acentria_finance : {}
  const tls = isRecord(record.tls) ? record.tls : {}

  return {
    source: record.source === 'env' ? 'env' : 'backend',
    handledBy: record.handled_by === 'acentria_finance' ? 'acentria_finance' : 'acensure',
    url: typeof finance.url === 'string' ? finance.url : '',
    apiKeyConfigured: finance.api_key_configured === true,
    apiKeyPreview: typeof finance.api_key_preview === 'string' ? finance.api_key_preview : null,
    ready: finance.ready === true,
    missing: Array.isArray(finance.missing) ? finance.missing.filter((m): m is string => typeof m === 'string') : [],
    profile: normalizeProfile(record),
    certPasswordConfigured: tls.cert_password_configured === true,
  }
}

/** Turns "posting.branch" / "url" / "api_key" from the API into a label for the banner. */
export function describeMissingField(path: string): string {
  if (path === 'url') return 'Finance URL'
  if (path === 'api_key') return 'API key'

  const [groupKey, fieldKey] = path.split('.')
  const group = FINANCE_GROUPS.find((item) => item.key === groupKey)
  const field = group?.fields.find((item) => item.key === fieldKey)

  return group && field ? `${group.title}: ${field.label}` : path
}

/**
 * PATCH body. URL, API key and the profile groups are only sent for Acentria Finance. A blank API
 * key or key password is left out so the saved secret is kept (send `api_key: ''` to clear the key).
 */
export function buildFinanceHandlerPayload(
  handledBy: FinanceHandledBy,
  url: string,
  apiKey: string,
  profile?: FinanceProfile,
): FinanceHandlerPayload {
  const payload: FinanceHandlerPayload = { handled_by: handledBy }

  if (handledBy !== 'acentria_finance') return payload

  if (url.trim() !== '') payload.url = url.trim()
  if (apiKey.trim() !== '') payload.api_key = apiKey.trim()

  if (profile) {
    for (const group of FINANCE_GROUPS) {
      const values: Record<string, string> = {}

      for (const field of group.fields) {
        const value = (profile[group.key]?.[field.key] ?? '').trim()
        // Secrets stay untouched unless the user typed a new one.
        if (field.secret && value === '') continue
        values[field.key] = value
      }

      payload[group.key] = values
    }
  }

  return payload
}
