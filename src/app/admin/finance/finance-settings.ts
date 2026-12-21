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
      { key: 'subsidiary_code', label: 'Subsidiary code', placeholder: 'BROKING', required: true },
      { key: 'branch', label: 'Branch', placeholder: '101', required: true },
      { key: 'country_iso', label: 'Country ISO (3 letters)', placeholder: 'KEN', required: true },
      { key: 'currency_rate', label: 'Currency rate', placeholder: '1', required: true },
      { key: 'invoice_type', label: 'Invoice type', placeholder: 'POL', required: true },
      { key: 'created_by', label: 'Created by', placeholder: 'accensure-service', required: true },
    ],
  },
  {
    key: 'accounting',
    title: 'Accounting codes',
    description:
      'Type of business, transaction type and channel code sent on debit notes (receivable, from the insured) and credit notes (payable, to the insurer). Channel code is also the partner channel type.',
    fields: [
      { key: 'debit_type_of_bus', label: 'Debit: type of business', placeholder: 'DRC', required: true },
      { key: 'debit_transaction_type', label: 'Debit: transaction type', placeholder: 'DRN', required: true },
      { key: 'debit_channel_code', label: 'Debit: channel code', placeholder: 'INSURED', required: true },
      { key: 'credit_type_of_bus', label: 'Credit: type of business', placeholder: 'DRC', required: true },
      { key: 'credit_transaction_type', label: 'Credit: transaction type', placeholder: 'CRN', required: true },
      { key: 'credit_channel_code', label: 'Credit: channel code', placeholder: 'INSCO', required: true },
      { key: 'partner_number', label: 'Preview partner number (optional)', placeholder: 'ACE0000001' },
    ],
  },
  {
    key: 'receipt',
    title: 'Receipts',
    description: 'Bank account and collector sent on payment receipts.',
    fields: [
      { key: 'bank_account', label: 'Bank account', placeholder: '00101011', required: true },
      { key: 'collected_by', label: 'Collected by (max 20 characters)', placeholder: 'accensure-service', required: true },
    ],
  },
  {
    key: 'payment_methods',
    title: 'Payment method codes',
    description: 'Finance code per payment method. Blank uses 676 for M-Pesa and EFT for the rest.',
    fields: [
      { key: 'M-Pesa', label: 'M-Pesa', placeholder: '676' },
      { key: 'Paystack', label: 'Paystack', placeholder: 'EFT' },
      { key: 'Pesapal', label: 'Pesapal', placeholder: 'EFT' },
      { key: 'PayPal', label: 'PayPal', placeholder: 'EFT' },
      { key: 'IntaSend', label: 'IntaSend', placeholder: 'EFT' },
      { key: 'DPO', label: 'DPO', placeholder: 'EFT' },
      { key: 'Credit', label: 'Credit', placeholder: 'EFT' },
      { key: 'Cash', label: 'Cash', placeholder: 'EFT' },
    ],
  },
  {
    key: 'bank_details',
    title: 'Bank payment details',
    description: 'Shown to customers on the cash / bank payment tab at checkout.',
    fields: [
      { key: 'bank_name', label: 'Bank name' },
      { key: 'account_name', label: 'Account name' },
      { key: 'account_number', label: 'Account number' },
      { key: 'branch', label: 'Bank branch' },
      { key: 'cheque', label: 'Cheque instructions' },
      { key: 'swift_code', label: 'SWIFT code' },
      { key: 'eft', label: 'EFT details' },
      { key: 'office_location', label: 'Office location' },
    ],
  },
  {
    key: 'tls',
    title: 'Client certificate (optional)',
    description: 'Only if Finance requires mTLS. Relative paths are read from the server storage folder.',
    fields: [
      { key: 'cert_path', label: 'Certificate path', placeholder: 'app/certs/finance.crt' },
      { key: 'key_path', label: 'Private key path', placeholder: 'app/certs/finance.key' },
      { key: 'cert_password', label: 'Key password', secret: true },
    ],
  },
]

/** Field values per group, e.g. `profile.posting.branch`. */
export type FinanceProfile = Record<FinanceGroupKey, Record<string, string>>

export type FinanceHandlerSettings = {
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
