/**
 * Pure helpers for the admin Claims screens.
 * The API is the source of truth; these only shape dates, words, and JSON
 * the pages already received (UseApiQuery returns the JSON body, which is axios response.data).
 */

export const CLAIM_PRODUCT = 'Motor'
export const CLAIM_NOTE_WORD_LIMIT = 300
export const TAT_WARNING_DAYS = 2

/** Paths under the existing axios client (auth + org header are already sent). */
export const CLAIMS_API = {
  policies: 'claims/policies',
  policiesByIdNumber: 'claims/policies/by-id-number',
  policy: (certificateId: number | string) => `claims/policies/${certificateId}`,
  types: 'claims/types',
  handlers: 'claims/handlers',
  claims: 'claims',
  dashboard: 'claims/dashboard',
  claim: (uuid: string) => `claims/${uuid}`,
  status: (uuid: string) => `claims/${uuid}/status`,
  statusCatalog: 'claims/status-catalog',
  recheck: (uuid: string) => `claims/${uuid}/recheck`,
  documentUpload: (uuid: string, expectedDocumentId: number | string) =>
    `claims/${uuid}/documents/${expectedDocumentId}/files`,
  externalDocumentUpload: (uuid: string) => `claims/${uuid}/external-documents`,
  documentRequest: (uuid: string) => `claims/${uuid}/documents/request`,
  documentReview: (uuid: string, documentId: number | string) =>
    `claims/${uuid}/documents/${documentId}/review`,
  settings: 'claims/settings',
  settingsInsurers: 'claims/settings/insurers',
  claimHandler: 'claims/settings/claim-handler',
  claimHandlerTest: 'claims/settings/claim-handler/test',
  requirements: 'claims/document-requirements',
  requirement: (id: number | string) => `claims/document-requirements/${id}`,
  templates: 'claims/email-templates',
  template: (type: string) => `claims/email-templates/${encodeURIComponent(type)}`,
  templateTest: (type: string) => `claims/email-templates/${encodeURIComponent(type)}/test`,
  emails: (uuid: string) => `claims/${uuid}/emails`,
  emailPreview: (uuid: string) => `claims/${uuid}/emails/preview`,
  /** BrokerSuite360 proxy (server-to-server). Token never leaves Acensure. */
  bs360Search: 'claims/external/brokersuite360/search',
  bs360Claims: 'claims/external/brokersuite360/claims',
  bs360Claim: (claimNo: string) =>
    `claims/external/brokersuite360/claims/${claimNo.split('/').map(encodeURIComponent).join('/')}`,
  bs360Retry: (ref: string) =>
    `claims/external/brokersuite360/claims/${encodeURIComponent(ref)}/retry`,
} as const

/**
 * Customer (My Claims) endpoints. Same JSON shapes as the admin ones, but the API only
 * returns covers and claims that belong to the signed-in customer.
 */
export const CUSTOMER_CLAIMS_API = {
  policies: 'claims/me/policies',
  policy: (certificateId: number | string) => `claims/me/policies/${certificateId}`,
  claims: 'claims/me',
  claim: (uuid: string) => `claims/me/${uuid}`,
} as const

/** API always uses search_by=any (registration OR policy OR email). */
export const POLICY_SEARCH_ANY = 'any' as const

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

/**
 * Display dates as DD/Month Name/YYYY (e.g. 13/October/2026).
 * Keeps ISO (YYYY-MM-DD) for form validation; call this only when showing to staff.
 */
export function formatClaimDisplayDate(value: string | null | undefined): string {
  if (!value) return '—'
  const iso = value.slice(0, 10)
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return value
  const year = match[1]
  const monthIndex = Number(match[2]) - 1
  const day = match[3]
  if (monthIndex < 0 || monthIndex > 11) return value
  return `${day}/${MONTH_NAMES[monthIndex]}/${year}`
}

/** Matches App\Enums\Claims\ClaimStatus exactly. */
export const CLAIM_STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'registration_hold', label: 'Registration Hold' },
  { value: 'document_pending', label: 'Documents Incomplete – Awaiting' },
  { value: 'claim_notified', label: 'Claim Notified' },
  { value: 'submitted_to_insurer', label: 'Submitted to Insurer' },
  { value: 'assessment_scheduled', label: 'Assessment / Inspection Scheduled' },
  { value: 'assessment_report_received', label: 'Assessment Report Received' },
  { value: 'under_investigation', label: 'Under Insurer Investigation' },
  { value: 'approved', label: 'Approved' },
  { value: 'repair_in_progress', label: 'Repair in Progress' },
  { value: 'repair_completed', label: 'Repair Completed – Vehicle Released' },
  { value: 'vehicle_write_off', label: 'Vehicle Write-off' },
  { value: 'declined', label: 'Declined' },
  { value: 'settled', label: 'Claim Closed' },
  { value: 'reopened', label: 'Claim Reopened' },
] as const

export type TatBadge = 'on_track' | 'due_soon' | 'overdue' | 'closed'
export type GateStatus = 'pass' | 'warning' | 'fail' | 'unknown'

export type GateBanner = {
  key: 'premium' | 'risk_note' | 'debit'
  title: string
  status: GateStatus
  message: string
}

export type ClaimsPagination = {
  current_page?: number
  last_page?: number
  per_page?: number
  total?: number
}

export type ClaimListRow = {
  uuid: string
  claim_number: string
  handled_by: 'acensure360' | 'brokersuite360'
  external_claim_number: string | null
  external_status_label: string | null
  insurer_claim_number: string | null
  registration_number: string | null
  policy_number: string | null
  status: string
  status_label: string
  tat_badge: TatBadge | null
  tat_due_date: string | null
  claimant_name: string | null
  handler_name: string | null
  loss_date: string | null
}

/** Org setting: who owns claim handling for this location. */
export type ClaimHandlerSettings = {
  handledBy: 'acensure360' | 'brokersuite360'
  baseUrl: string
  tokenConfigured: boolean
  tokenPreview: string | null
  mode: 'live' | 'mock' | 'unconfigured'
  documentsEnabled: boolean
}

export type PolicyVehicle = {
  id: string
  label: string
  registrationNumber: string | null
  make: string | null
  model: string | null
  preselected: boolean
  certificateId: string | null
  /** False when another cover is in force for this vehicle today (overlap). */
  canRegister: boolean
  /** Plain-language reason when the cover cannot take a claim. */
  reason: string | null
}

export type PolicyDocumentSlot = {
  key: string
  label: string
  mandatory: boolean
  found: boolean
  hint: string | null
  /** Linked file already on the cover (KYC / certificate), not an insurer template. */
  downloadUrl: string | null
  /** Blank form the clerk can download, fill, and upload. */
  templateUrl: string | null
  /** Sample / filled example from the insurer. */
  exampleUrl: string | null
  claimTypeIds: string[]
  requirementId: string | null
}

export type PolicySnapshot = {
  certificateId: string
  registration: string | null
  policyNumber: string | null
  certificateNumber: string | null
  customerName: string | null
  customerEmail: string | null
  customerPhone: string | null
  /** Quoting / selected company (broker) name — used on “Date notified to …” labels. */
  organizationName: string | null
  insurerName: string | null
  insurerClaimsEmail: string | null
  coverType: string | null
  issuedDate: string | null
  expiryDate: string | null
  vehicles: PolicyVehicle[]
  selectedVehicleId: string | null
  banners: GateBanner[]
  /** Short words for the three gate tiles: "Active", "Approved", ... Null when the API sent none. */
  riskNoteLabel: string | null
  debitNoteLabel: string | null
  /** Instalments paid out of the total, for the "1 of 2 paid" tile. */
  premiumPaid: { paid: number; total: number } | null
  documents: PolicyDocumentSlot[]
}

/** Matches config/claims.php dates.min_gap_days — notification must be this many days after loss. */
export const CLAIM_NOTIFICATION_GAP_DAYS = 1

/** Premium payment summary shown on a search hit ("Premium fully paid"). */
export type PolicyPremium = {
  /** unpaid | partial | paid */
  status: string
  label: string | null
  paidCount: number
  totalCount: number
  paidAmount: number | null
  totalAmount: number | null
  currency: string
}

/** Claim history of the vehicle on a search hit. */
export type PolicyClaimHistory = {
  total: number
  open: number
  lastStatus: string | null
  lastStatusLabel: string | null
}

export type PolicySearchHit = {
  certificateId: string
  /** Needed for the certificate PDF download (the endpoint is keyed by invoice). */
  invoiceId: string | null
  purchaseId: string | null
  registration: string | null
  policyNumber: string | null
  certificateNumber: string | null
  insuredName: string | null
  insuredEmail: string | null
  insurerName: string | null
  coverFrom: string | null
  coverTo: string | null
  /** Raw cover status: active, pending, expired, overlaps, cancelled, inactive. */
  status: string | null
  /** Set on an overlapping cover: the certificate that is actually in force. */
  winnerCertificateId: string | null
  vehicleId: string | null
  vehicleYear: number | null
  coverType: string | null
  vehicleClass: string | null
  sumInsured: number | null
  premium: PolicyPremium | null
  policiesOnRecord: number
  claims: PolicyClaimHistory
  vehicles: PolicyVehicle[]
  /** True when this cover is the one in force for its vehicle today and can take a claim. */
  canRegister: boolean
  /** Badge text such as Active, Overlaps, Pending, or Expired. */
  statusLabel: string | null
  /** Why the cover cannot take a claim, shown under the card. */
  reason: string | null
}

export type ClaimTypeOption = {
  id: string
  name: string
  defaultTatDays: number
}

export type ClaimDocumentSlot = {
  id: string
  label: string
  state: string
  mandatory: boolean
  requestNote: string | null
  downloadUrl: string | null
  templateUrl: string | null
  exampleUrl: string | null
  fileName: string | null
  slotKey: string | null
  /** Set on the Motor Certificate slot. The certificate PDF is fetched by this invoice id, not by a file URL. */
  certificateInvoiceId: string | null
}

/** One value saved with a status change. `value` shape depends on `type` (see StatusDetailItem). */
export type StatusDetailItem =
  | { key: string; label: string; type: 'text' | 'date'; value: string }
  | { key: string; label: string; type: 'number'; value: number }
  | { key: string; label: string; type: 'file'; value: { fileId: number; fileName: string; downloadUrl: string | null } }
  | { key: string; label: string; type: 'automated_list'; value: { expectedDocumentId: number; label: string }[] }

export type StatusDetailSection = {
  key: string
  label: string
  items: StatusDetailItem[]
}

export type ClaimHistoryItem = {
  id: string
  fromStatus: string | null
  toStatus: string
  reason: string | null
  /** Catalog reason code, null for free-text reasons. */
  reasonCode: string | null
  /** Agent notes sent in the status email. */
  description: string | null
  /** Detail sections filled in for the reason (assessor details, files, missing documents). */
  details: StatusDetailSection[]
  at: string | null
  userName: string | null
}

/** Field types the status catalog uses (config claims.status_reasons on the API). */
export type StatusFieldType = 'text' | 'date' | 'file' | 'number' | 'automated_list'

export type StatusField = {
  type: StatusFieldType
  key: string
  label: string
  required: boolean
  placeholder: string | null
  currency: string | null
}

export type StatusSection = {
  key: string
  label: string
  fields: StatusField[]
}

export type StatusReason = {
  code: string
  label: string
  sections: StatusSection[]
}

export type StatusCatalog = {
  /** Reasons per status value. Statuses with no reasons take a free-text reason. */
  reasons: Record<string, StatusReason[]>
  description: {
    label: string
    required: boolean
    maxLength: number
    placeholder: string
    helpText: string
  }
}

/** A document the claim still needs, shown as the read-only list on "Missing document(s) flagged". */
export type MissingDocument = {
  id: string
  label: string
  mandatory: boolean
}

export type ClaimDetail = ClaimListRow & {
  handlerId: string
  handlerEmail: string | null
  customerEmail: string | null
  customerPhone: string | null
  organizationName: string | null
  insurerName: string | null
  insurerClaimsEmail: string | null
  category: string
  claimTypeName: string | null
  claimedAmount: string
  tatDays: string
  notifiedToOrganizationDate: string | null
  notifiedToInsurerDate: string | null
  note: string | null
  certificateNumber: string | null
  /** Cover type saved with the claim, for example "Comprehensive". Old claims may not have it. */
  coverType: string | null
  currency: string
  /** Days until the TAT due date (negative = overdue). */
  tatDaysRemaining: number | null
  /** Instalments paid, from the policy check saved on the claim. */
  premium: ClaimPremium | null
  riskNoteLabel: string | null
  debitNoteLabel: string | null
  /** ISO time the claim was registered. */
  registeredAt: string | null
  allowedNextStatuses: { value: string; label: string }[]
  documents: ClaimDocumentSlot[]
  /** BrokerSuite360 checklist stored in Acensure. Null on Acensure360 claims. */
  externalDocuments: ExternalClaimDocuments | null
  /** Live BrokerSuite360 status from the last claim-detail sync. Null on Acensure360 claims. */
  externalStatus: ExternalClaimStatus | null
  missingDocuments: MissingDocument[]
  history: ClaimHistoryItem[]
  emails: ClaimEmailLog[]
  banners: GateBanner[]
}

export type ExternalClaimWaitingOn = {
  code: string | null
  label: string | null
}

/** One BrokerSuite360 history event: received, acknowledged, status, or rejected. */
export type ExternalClaimHistoryItem = {
  event: string
  label: string
  date: string | null
}

/** BrokerSuite360 claim-detail status fields shown on the staff claim page. */
export type ExternalClaimStatus = {
  acknowledgementStatus: string
  label: string | null
  date: string | null
  waitingOn: ExternalClaimWaitingOn | null
  reviewSeconds: number | null
  reviewComplete: boolean
  rejectionReason: string | null
  expectedTurnaroundDays: number | null
  history: ExternalClaimHistoryItem[]
}

/** One row from GET claims/external/brokersuite360/claims?policy_number= */
export type PolicyClaimRow = {
  uuid: string | null
  claimNumber: string | null
  claimNo: string
  claimType: string | null
  acknowledgementStatus: string | null
  statusLabel: string | null
  waitingOnLabel: string | null
  receivedAt: string | null
  canOpen: boolean
}

export type ExternalClaimDocumentItem = {
  id: number
  title: string
  preselected: boolean
  state: 'on_file' | 'attached' | 'outstanding' | string
  originalName: string | null
  downloadUrl: string | null
}

export type ExternalClaimDocuments = {
  deferred: boolean
  received: number[]
  outstanding: number[]
  items: ExternalClaimDocumentItem[]
  outstandingDocuments: { id: number; title: string }[]
  upstreamPending: boolean
}

export type ClaimPremium = {
  paidCount: number
  totalCount: number
  paidAmount: number
  totalAmount: number
  /** 0-100, for the progress bar. */
  percent: number
}

export type ClaimEmailLog = {
  id: string
  subject: string
  /** All recipients joined for display: "a@x.com, b@y.com". */
  recipients: string
  to: string[]
  cc: string[]
  /** HTML saved with the email (already limited by the API, still show it sandboxed). */
  body: string
  template: string | null
  /** queued | sent | failed */
  status: string
  senderName: string | null
  /** True for mails the system sent by itself (acknowledgement), false for ones a person sent. */
  isAuto: boolean
  at: string | null
}

export type ClaimEmailTemplate = {
  type: string
  label: string
  subject: string
  body: string
  placeholders: string[]
  /** True when this organisation saved its own wording over the system default. */
  isOverride: boolean
}

/** One insurer row in the Claims settings sidebar (GET claims/settings/insurers). */
export type ClaimSettingsInsurer = {
  id: string
  name: string
  country: string | null
  /** Empty string when no valid claims inbox is saved. */
  claimsEmail: string
  /** Optional CC addresses copied when a notice goes to this insurer. */
  claimsCc: string[]
  requirementsCount: number
  openClaimsCount: number
}

export type ClaimSettingsInsurers = {
  insurers: ClaimSettingsInsurer[]
  totals: { insurers: number; emailsSet: number }
}

export type ClaimDocumentRequirement = {
  id: string
  label: string
  description: string
  mandatory: boolean
  allowsMultiple: boolean
  claimTypeIds: string[]
  insurerOrganizationId: string | null
  templateUrl: string | null
  exampleUrl: string | null
}

export type InsurerClaimsContact = {
  organizationId: string
  name: string
  claimsEmail: string
}

/** One uploaded claim file that can go out with an email. `fileId` is what the send endpoint takes in `attachment_ids`. */
export type EmailAttachmentOption = {
  fileId: number
  documentLabel: string
  fileName: string
  size: number
  isCurrent: boolean
}

export type EmailPreview = {
  subject: string
  body: string
  warnings: string[]
  /** True when the claim's insurer has no claims email on file. */
  insurerEmailMissing: boolean
  attachments: EmailAttachmentOption[]
  /** File ids to tick straight away (files uploaded with a status change). */
  selectedAttachmentIds: number[]
  /** Template the preview was built from, when the API says. */
  template: string | null
}

/** The API refuses emails whose attachments add up to more than this (config claims.email.max_attachment_bytes). */
export const CLAIM_EMAIL_ATTACHMENT_LIMIT_BYTES = 20 * 1024 * 1024

type JsonBody = {
  data?: unknown
  /** Extra numbers some list endpoints send next to `data` (claims list with summary=1). */
  summary?: unknown
  pagination?: ClaimsPagination
  message?: unknown
  requires_confirmation?: unknown
}

const BANNER_COPY: Record<GateBanner['key'], Record<GateStatus, string>> = {
  premium: {
    pass: 'Premium is fully paid.',
    warning: 'Some instalments are still unpaid. You can still register this claim.',
    fail: 'No premium has been paid. This claim will be saved as Registration Hold.',
    unknown: 'Policy check did not return the premium result.',
  },
  risk_note: {
    pass: 'Risk note is active and still in force.',
    warning: 'Check the risk note before you rely on this cover.',
    fail: 'Risk note is not active. This claim will be saved as Registration Hold.',
    unknown: 'Policy check did not return the risk note result.',
  },
  debit: {
    pass: 'Debit note is approved because this cover was issued.',
    warning: 'Debit note is approved because this cover was issued.',
    fail: 'There is no issued certificate, so this cover cannot be claimed.',
    unknown: 'Policy check did not return the debit note result.',
  },
}

const emptySlotUrls = {
  downloadUrl: null as string | null,
  templateUrl: null as string | null,
  exampleUrl: null as string | null,
}

const FALLBACK_SLOTS: PolicyDocumentSlot[] = [
  { key: 'motor_certificate', label: 'Motor certificate', mandatory: true, found: false, hint: null, ...emptySlotUrls, claimTypeIds: [], requirementId: null },
  { key: 'identity_card', label: 'National ID', mandatory: true, found: false, hint: null, ...emptySlotUrls, claimTypeIds: [], requirementId: null },
  { key: 'vehicle_logbook', label: 'Logbook', mandatory: true, found: false, hint: null, ...emptySlotUrls, claimTypeIds: [], requirementId: null },
  {
    key: 'driving_licence',
    label: 'Driving licence',
    mandatory: false,
    found: false,
    hint: 'Not found on policy — please upload',
    ...emptySlotUrls,
    claimTypeIds: [],
    requirementId: null,
  },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function pickString(record: Record<string, unknown> | null, keys: string[]): string | null {
  if (!record) return null
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return null
}

function pickNumber(record: Record<string, unknown> | null, keys: string[]): number | null {
  const text = pickString(record, keys)
  if (!text) return null
  const amount = Number(text)
  return Number.isFinite(amount) ? amount : null
}

function pickBool(record: Record<string, unknown>, keys: string[], fallback = false): boolean {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'boolean') return value
    if (value === 1 || value === '1' || value === 'true') return true
    if (value === 0 || value === '0' || value === 'false') return false
  }
  return fallback
}

function personName(record: Record<string, unknown> | null, keys: string[]): string | null {
  if (!record) return null
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (isRecord(value)) {
      const name = pickString(value, ['name', 'full_name'])
      if (name) return name
    }
  }
  return null
}

function emailFrom(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.includes('@')) return value.trim()
    if (isRecord(value)) {
      const email = pickString(value, ['email', 'claims_email', 'insurer_email'])
      if (email?.includes('@')) return email
    }
  }
  return null
}

function dateOnly(value: string | null): string | null {
  if (!value) return null
  return value.slice(0, 10)
}

/** Uppercase and drop spaces/dashes so "kdd 123a" matches "KDD123A". */
export function normalizeRegistration(value: string): string {
  return value.toUpperCase().replace(/[\s-]+/g, '')
}

/** Same normalization as the API uses for loose policy number matching. */
export function compactPolicyNumber(value: string): string {
  return normalizeRegistration(value)
}

/** Words are split on whitespace. Empty text is 0. The claim note allows 300. */
export function countWords(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

/** Add calendar days to a YYYY-MM-DD date without shifting across time zones. */
export function addCalendarDays(isoDate: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/**
 * Earliest allowed org/insurer notification date:
 * max(today, loss + CLAIM_NOTIFICATION_GAP_DAYS). Future dates are allowed.
 */
export function earliestClaimNotificationDate(
  lossDate: string | null | undefined,
  today = todayInNairobi(),
  gapDays = CLAIM_NOTIFICATION_GAP_DAYS,
): string {
  if (!lossDate) {
    return today
  }
  const afterLoss = addCalendarDays(lossDate, gapDays)
  if (!afterLoss) {
    return today
  }
  return afterLoss > today ? afterLoss : today
}

/** Today's date in Africa/Nairobi, as YYYY-MM-DD. */
export function todayInNairobi(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Yesterday in Africa/Nairobi, as YYYY-MM-DD. */
export function yesterdayInNairobi(now = new Date()): string {
  const today = todayInNairobi(now)
  return addCalendarDays(today, -1) ?? today
}

export type LossDateBounds = {
  min: string
  max: string
} | null

/**
 * Selectable date-of-loss window: [yesterday, today] ∩ [cover_from, cover_to].
 * Returns null when there is no overlap (claim cannot be triggered).
 */
export function lossDateBounds(input: {
  issuedDate?: string | null
  expiryDate?: string | null
  today?: string
}): LossDateBounds {
  const today = input.today ?? todayInNairobi()
  const yesterday = addCalendarDays(today, -1)
  if (!yesterday) return null

  const coverFrom = dateOnly(input.issuedDate ?? null)
  const coverTo = dateOnly(input.expiryDate ?? null)

  let min = yesterday
  let max = today

  if (coverFrom && coverFrom > min) {
    min = coverFrom
  }
  if (coverTo && coverTo < max) {
    max = coverTo
  }

  if (min > max) {
    return null
  }

  return { min, max }
}

/**
 * Why a claim cannot be filed when the loss window is empty.
 * Future-start covers get a specific "not active until" sentence.
 */
export function coverClaimBlockedMessage(input: {
  issuedDate?: string | null
  expiryDate?: string | null
  today?: string
}): string {
  const today = input.today ?? todayInNairobi()
  const coverFrom = dateOnly(input.issuedDate ?? null)

  if (coverFrom && coverFrom > today) {
    return `Cover is not active until ${formatClaimDisplayDate(coverFrom)}, claim cannot be registered`
  }

  return 'This cover is not in force for yesterday or today, so a claim cannot be registered'
}

export function humanizeStatus(status: string | null | undefined): string {
  if (!status) return '—'
  if (status.includes(' ')) return status
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

/**
 * The status after the current one in the API's dropdown order, for the "Next" hint.
 * Open claims can move to any status (including their own), so the first allowed one is not the next step.
 */
export function nextStatusLabel(current: string, allowed: { value: string; label: string }[]): string | null {
  const index = allowed.findIndex((option) => option.value === current)
  if (index === -1) return allowed[0]?.label ?? null
  return allowed[index + 1]?.label ?? null
}

export function isClosedStatus(status: string | null | undefined): boolean {
  const value = (status ?? '').toLowerCase()
  return value === 'settled' || value === 'declined' || value.includes('closed')
}

export function isHoldStatus(status: string | null | undefined): boolean {
  return (status ?? '').toLowerCase().includes('hold')
}

/**
 * TAT badge from a due date.
 * Overdue = before today. Due soon = today through today + warning days (default 2).
 * Closed and Registration Hold claims do not show a countdown.
 */
export function resolveTatBadge(input: {
  dueDate?: string | null
  today: string
  warningDays?: number
  closed?: boolean
  onHold?: boolean
}): TatBadge | null {
  if (input.closed || input.onHold) return null
  const due = dateOnly(input.dueDate ?? null)
  const today = dateOnly(input.today)
  if (!due || !today) return null
  if (today > due) return 'overdue'
  const horizon = addCalendarDays(today, input.warningDays ?? TAT_WARNING_DAYS)
  if (horizon && due <= horizon) return 'due_soon'
  return 'on_track'
}

export function tatBadgeLabel(badge: TatBadge | string | null | undefined): string {
  if (badge === 'on_track') return 'On track'
  if (badge === 'due_soon') return 'Due soon'
  if (badge === 'overdue') return 'Overdue'
  if (badge === 'closed') return 'Closed'
  return badge ? humanizeStatus(badge) : ''
}

/** Prefer the API badge. If it is missing, work it out from the due date. */
export function displayTatBadge(input: {
  tatBadge?: string | null
  tatDueDate?: string | null
  status?: string | null
  today?: string
}): TatBadge | null {
  const api = (input.tatBadge ?? '').trim().toLowerCase().replace(/\s+/g, '_')
  if (api === 'on_track' || api === 'due_soon' || api === 'overdue' || api === 'closed') {
    return api
  }
  return resolveTatBadge({
    dueDate: input.tatDueDate,
    today: input.today ?? todayInNairobi(),
    closed: isClosedStatus(input.status),
    onHold: isHoldStatus(input.status),
  })
}

function premiumBannerStatus(status: string): GateStatus {
  if (status === 'paid') return 'pass'
  if (status === 'partial') return 'warning'
  if (status === 'unpaid') return 'fail'
  return 'unknown'
}

function riskBannerStatus(passed: boolean | null, status: string): GateStatus {
  if (passed === true) return 'pass'
  if (passed === false) return 'fail'
  if (status === 'active') return 'pass'
  if (!status) return 'unknown'
  return 'fail'
}

function debitBannerStatus(status: string, passed: boolean | null): GateStatus {
  if (status === 'approved' || passed === true) return 'pass'
  if (status === 'not_approved' || passed === false) return 'fail'
  return 'unknown'
}

function bannerMessage(key: GateBanner['key'], status: GateStatus, raw: string): string {
  if (!raw || /sync_status|finance sync|sync status/i.test(raw)) {
    return BANNER_COPY[key][status]
  }
  return raw
}

/**
 * Map API `gate` (premium / risk_note / debit_note) to the three UI banners.
 * Debit is about the certificate existing — never finance sync.
 */
export function readGateBanners(source: unknown): GateBanner[] {
  const record = isRecord(source) ? source : null
  if (!record) {
    return [
      { key: 'premium', title: 'Premium', status: 'unknown', message: BANNER_COPY.premium.unknown },
      { key: 'risk_note', title: 'Risk note', status: 'unknown', message: BANNER_COPY.risk_note.unknown },
      { key: 'debit', title: 'Debit note', status: 'unknown', message: BANNER_COPY.debit.unknown },
    ]
  }

  const premium = isRecord(record.premium) ? record.premium : null
  const risk = isRecord(record.risk_note) ? record.risk_note : isRecord(record.risk) ? record.risk : null
  const debit = isRecord(record.debit_note) ? record.debit_note : isRecord(record.debit) ? record.debit : null

  const premiumStatus = premium
    ? premiumBannerStatus((pickString(premium, ['status']) ?? '').toLowerCase())
    : 'unknown'
  const premiumMessage = premium
    ? (pickString(premium, ['warning', 'reason', 'label']) ?? '')
    : ''

  const riskPassed = risk && typeof risk.passed === 'boolean' ? risk.passed : null
  const riskStatus = risk
    ? riskBannerStatus(riskPassed, (pickString(risk, ['status']) ?? '').toLowerCase())
    : 'unknown'
  const riskMessage = risk
    ? (pickString(risk, ['reason', 'label']) ?? '')
    : ''

  const debitPassed = debit && typeof debit.passed === 'boolean' ? debit.passed : null
  const debitStatus = debit
    ? debitBannerStatus((pickString(debit, ['status']) ?? '').toLowerCase(), debitPassed)
    : 'unknown'
  const debitMessage = debit
    ? (pickString(debit, ['reason', 'label']) ?? '')
    : ''

  return [
    {
      key: 'premium',
      title: 'Premium',
      status: premiumStatus,
      message: bannerMessage('premium', premiumStatus, premiumMessage),
    },
    {
      key: 'risk_note',
      title: 'Risk note',
      status: riskStatus,
      message: bannerMessage('risk_note', riskStatus, riskMessage),
    },
    {
      key: 'debit',
      title: 'Debit note',
      status: debitStatus,
      message: bannerMessage('debit', debitStatus, debitMessage),
    },
  ]
}

export function readRecord(body: JsonBody | null | undefined, nestedKeys: string[]): Record<string, unknown> | null {
  const data = body?.data
  if (!isRecord(data)) return null
  for (const key of nestedKeys) {
    const nested = data[key]
    if (isRecord(nested)) return nested
  }
  return data
}

export function readPaginated<T>(body: JsonBody | null | undefined, nestedKeys: string[]): {
  rows: T[]
  pagination: ClaimsPagination
} {
  const top = body?.pagination ?? {}
  const data = body?.data
  if (Array.isArray(data)) {
    return { rows: data as T[], pagination: top }
  }
  if (isRecord(data)) {
    for (const key of nestedKeys) {
      if (Array.isArray(data[key])) {
        const nestedPagination = isRecord(data.pagination) ? data.pagination as ClaimsPagination : top
        return { rows: data[key] as T[], pagination: nestedPagination }
      }
    }
  }
  return { rows: [], pagination: top }
}

function idList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (typeof item === 'number' || typeof item === 'string') return String(item)
    if (isRecord(item)) return pickString(item, ['id', 'value']) ?? ''
    return ''
  }).filter(Boolean)
}

function readSlots(record: Record<string, unknown> | null): PolicyDocumentSlot[] {
  if (!record) return []
  const raw = record.documents ?? record.document_slots ?? record.document_requirements
  if (!Array.isArray(raw)) return []
  return raw.filter(isRecord).map((slot) => {
    const state = (pickString(slot, ['state']) ?? '').toLowerCase()
    const found = state === 'linked' || pickBool(slot, ['found', 'on_policy', 'linked'])
    return {
      key: pickString(slot, ['key', 'slot_key', 'code']) ?? pickString(slot, ['label']) ?? 'document',
      label: pickString(slot, ['label', 'name']) ?? 'Document',
      mandatory: pickBool(slot, ['is_mandatory', 'mandatory']),
      found,
      hint: pickString(slot, ['missing_message', 'hint', 'note', 'description']),
      downloadUrl: pickString(slot, ['download_url', 'url']),
      templateUrl: pickString(slot, ['template_url']),
      exampleUrl: pickString(slot, ['example_url']),
      claimTypeIds: idList(slot.applicable_claim_type_ids ?? slot.claim_type_ids ?? slot.claim_types),
      requirementId: pickString(slot, ['requirement_id']),
    }
  })
}

function extrasForType(typeName: string): PolicyDocumentSlot[] {
  const name = typeName.trim().toLowerCase()
  const slots: PolicyDocumentSlot[] = []
  const repairNames = ['accident damage', 'own damage', 'windscreen', 'third party property', 'third party property damage']
  if (repairNames.includes(name)) {
    slots.push({
      key: 'repair_estimate',
      label: 'Repair estimate',
      mandatory: true,
      found: false,
      hint: null,
      ...emptySlotUrls,
      claimTypeIds: [],
      requirementId: null,
    })
  }
  if (name === 'total loss') {
    slots.push({
      key: 'valuation_report',
      label: 'Valuation report',
      mandatory: true,
      found: false,
      hint: null,
      ...emptySlotUrls,
      claimTypeIds: [],
      requirementId: null,
    })
  }
  slots.push({
    key: 'claims_journey',
    label: 'Claims journey',
    mandatory: false,
    found: false,
    hint: 'Optional',
    ...emptySlotUrls,
    claimTypeIds: [],
    requirementId: null,
  })
  return slots
}

/** Upload slots for the register form. API slots win; known motor slots fill any gaps. */
export function slotsForClaimType(
  apiSlots: PolicyDocumentSlot[],
  typeName: string,
  typeId: string | null,
): PolicyDocumentSlot[] {
  const base = (apiSlots.length > 0 ? apiSlots : FALLBACK_SLOTS).filter((slot) => {
    if (!slot.claimTypeIds.length || !typeId) return true
    return slot.claimTypeIds.includes(String(typeId))
  })
  const keys = new Set(base.map((slot) => slot.key))
  const labels = new Set(base.map((slot) => slot.label.toLowerCase()))
  const extras = extrasForType(typeName).filter(
    (slot) => !keys.has(slot.key) && !labels.has(slot.label.toLowerCase()),
  )
  return [...base, ...extras]
}

function readVehicles(record: Record<string, unknown>): PolicyVehicle[] {
  const raw = record.vehicles ?? record.vehicle
  const list = Array.isArray(raw) ? raw : raw ? [raw] : []
  return list.filter(isRecord).map((vehicle) => {
    const id = pickString(vehicle, ['vehicle_id', 'id']) ?? ''
    const registrationNumber = pickString(vehicle, ['registration_number', 'registration'])
    const make = pickString(vehicle, ['make'])
    const model = pickString(vehicle, ['model'])
    const label = [registrationNumber, make, model].filter(Boolean).join(' · ') || `Vehicle ${id}`
    return {
      id,
      label,
      registrationNumber,
      make,
      model,
      preselected: pickBool(vehicle, ['preselected']),
      certificateId: pickString(vehicle, ['certificate_id']),
      canRegister: pickBool(vehicle, ['can_register']),
      reason: pickString(vehicle, ['reason']),
    }
  }).filter((vehicle) => vehicle.id)
}

export function normalizePolicyHit(raw: unknown): PolicySearchHit | null {
  if (!isRecord(raw)) return null
  const certificateId = pickString(raw, ['certificate_id', 'id'])
  if (!certificateId) return null
  const vehicles = readVehicles(raw)
  const preselected = vehicles.find((vehicle) => vehicle.preselected)
  const premium = childRecord(raw, 'premium')
  const claims = childRecord(raw, 'claims')
  return {
    certificateId,
    invoiceId: pickString(raw, ['invoice_id']),
    purchaseId: pickString(raw, ['purchase_id']),
    registration: preselected?.registrationNumber
      ?? vehicles[0]?.registrationNumber
      ?? pickString(raw, ['registration_number', 'registration']),
    policyNumber: pickString(raw, ['policy_number']),
    certificateNumber: pickString(raw, ['certificate_number']),
    insuredName: personName(raw, ['insured_name', 'customer_name', 'customer']),
    insuredEmail: pickString(raw, ['insured_email']),
    insurerName: personName(raw, ['insurer_name', 'insurer']),
    coverFrom: dateOnly(pickString(raw, ['cover_from', 'issued_date'])),
    coverTo: dateOnly(pickString(raw, ['cover_to', 'expiry_date'])),
    status: pickString(raw, ['status']),
    winnerCertificateId: pickString(raw, ['winner_certificate_id']),
    vehicleId: pickString(raw, ['vehicle_id']),
    vehicleYear: pickNumber(raw, ['vehicle_year']),
    coverType: pickString(raw, ['cover_type']),
    vehicleClass: pickString(raw, ['vehicle_class']),
    sumInsured: pickNumber(raw, ['sum_insured']),
    premium: premium
      ? {
          status: pickString(premium, ['status']) ?? 'unpaid',
          label: pickString(premium, ['label']),
          paidCount: numberOr(premium, ['paid_count']),
          totalCount: numberOr(premium, ['total_count']),
          paidAmount: pickNumber(premium, ['paid_amount']),
          totalAmount: pickNumber(premium, ['total_amount']),
          currency: pickString(premium, ['currency']) ?? 'KES',
        }
      : null,
    policiesOnRecord: numberOr(raw, ['policies_on_record'], 1),
    claims: {
      total: numberOr(claims, ['total']),
      open: numberOr(claims, ['open']),
      lastStatus: pickString(claims, ['last_status']),
      lastStatusLabel: pickString(claims, ['last_status_label']),
    },
    vehicles,
    canRegister: pickBool(raw, ['can_register']),
    statusLabel: pickString(raw, ['status_label']),
    reason: pickString(raw, ['reason']),
  }
}

/** Policy detail: top-level data has gate, policy, vehicles, selected_vehicle_id, documents. */
export function normalizePolicy(body: JsonBody | null | undefined): PolicySnapshot | null {
  const data = isRecord(body?.data) ? body.data : null
  if (!data) return null

  const policy = isRecord(data.policy) ? data.policy : data
  const certificateId = pickString(data, ['certificate_id'])
    ?? pickString(policy, ['certificate_id', 'id'])
  if (!certificateId) return null

  const vehicles = readVehicles(data).length ? readVehicles(data) : readVehicles(policy)
  const selected = pickString(data, ['selected_vehicle_id'])
    ?? pickString(policy, ['vehicle_id', 'selected_vehicle_id'])
  const gate = data.gate ?? policy.gate ?? data.gate_result

  return {
    certificateId,
    registration: pickString(policy, ['registration_number', 'registration']),
    policyNumber: pickString(policy, ['policy_number']),
    certificateNumber: pickString(policy, ['certificate_number']),
    customerName: personName(policy, ['insured_name', 'customer_name', 'customer']),
    customerEmail: emailFrom(policy, ['insured_email', 'customer_email', 'customer'])
      ?? pickString(policy, ['insured_email']),
    customerPhone: pickString(policy, ['insured_phone', 'customer_phone', 'phone']),
    organizationName: personName(policy, ['organization_name', 'organization', 'broker_name']),
    insurerName: personName(policy, ['insurer_name', 'insurer']),
    insurerClaimsEmail: emailFrom(policy, ['insurer_email', 'insurer_claims_email', 'claims_email', 'insurer']),
    coverType: pickString(policy, ['cover_type', 'cover']),
    issuedDate: dateOnly(pickString(policy, ['cover_from', 'issued_date', 'start_date'])),
    expiryDate: dateOnly(pickString(policy, ['cover_to', 'expiry_date', 'end_date'])),
    vehicles,
    selectedVehicleId: selected
      ?? vehicles.find((vehicle) => vehicle.preselected)?.id
      ?? (vehicles.length === 1 ? vehicles[0].id : null),
    banners: readGateBanners(gate),
    riskNoteLabel: pickString(childRecord(isRecord(gate) ? gate : null, 'risk_note'), ['label']),
    debitNoteLabel: pickString(childRecord(isRecord(gate) ? gate : null, 'debit_note'), ['label']),
    premiumPaid: readPremiumPaid(gate),
    documents: readSlots(data).length ? readSlots(data) : readSlots(policy),
  }
}

/** gate.premium paid_count / total_count, or null when the API did not send them. */
function readPremiumPaid(gate: unknown): { paid: number; total: number } | null {
  const premium = childRecord(isRecord(gate) ? gate : null, 'premium')
  const total = pickNumber(premium, ['total_count'])
  const paid = pickNumber(premium, ['paid_count'])
  return total !== null && paid !== null ? { paid, total } : null
}

function tatFrom(record: Record<string, unknown>, status: string): { badge: TatBadge | null; due: string | null } {
  const tat = isRecord(record.tat) ? record.tat : null
  const due = dateOnly(
    pickString(record, ['tat_due_date', 'expected_due_date'])
      ?? (tat ? pickString(tat, ['due_date', 'due']) : null),
  )
  const badgeRaw = pickString(record, ['tat_badge']) ?? (tat ? pickString(tat, ['badge']) : null)
  return {
    due,
    badge: displayTatBadge({ tatBadge: badgeRaw, tatDueDate: due, status }),
  }
}

export function normalizeClaimRow(raw: unknown): ClaimListRow | null {
  if (!isRecord(raw)) return null
  const uuid = pickString(raw, ['uuid'])
  if (!uuid) return null
  const handler = isRecord(raw.handler) ? raw.handler : null
  const claimant = isRecord(raw.claimant) ? raw.claimant : null
  const status = pickString(raw, ['status']) ?? ''
  const tat = tatFrom(raw, status)
  const handledBy = pickString(raw, ['handled_by']) === 'brokersuite360' ? 'brokersuite360' : 'acensure360'
  const externalStatus = pickString(raw, ['external_status_label'])
  return {
    uuid,
    claim_number: pickString(raw, ['claim_number']) ?? '—',
    handled_by: handledBy,
    external_claim_number: pickString(raw, ['external_claim_number']),
    external_status_label: externalStatus,
    insurer_claim_number: pickString(raw, ['insurer_claim_number']),
    registration_number: pickString(raw, ['registration_number', 'registration']),
    policy_number: pickString(raw, ['policy_number']),
    status,
    status_label: handledBy === 'brokersuite360' && externalStatus
      ? externalStatus
      : (pickString(raw, ['status_label']) ?? humanizeStatus(status)),
    tat_badge: tat.badge,
    tat_due_date: tat.due,
    claimant_name: claimant
      ? pickString(claimant, ['name'])
      : personName(raw, ['claimant_name', 'claimant']),
    handler_name: handler ? pickString(handler, ['name', 'full_name']) : pickString(raw, ['handler_name']),
    loss_date: dateOnly(pickString(raw, ['loss_date', 'date_of_loss'])),
  }
}

/** GET/PATCH claims/settings/claim-handler */
export function normalizeClaimHandlerSettings(body: JsonBody | null | undefined): ClaimHandlerSettings {
  const record = readRecord(body, [])
  const bs = isRecord(record?.brokersuite360) ? record.brokersuite360 : null
  const modeRaw = pickString(bs, ['mode'])
  return {
    handledBy: pickString(record, ['handled_by']) === 'brokersuite360' ? 'brokersuite360' : 'acensure360',
    baseUrl: pickString(bs, ['base_url']) ?? '',
    tokenConfigured: Boolean(bs && (bs.token_configured === true || bs.tokenConfigured === true)),
    tokenPreview: pickString(bs, ['token_preview']),
    mode: modeRaw === 'live' || modeRaw === 'mock' ? modeRaw : 'unconfigured',
    documentsEnabled: Boolean(bs && (bs.documents_enabled === true || bs.documentsEnabled === true)),
  }
}

function readStatusOptions(value: unknown): { value: string; label: string }[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (typeof item === 'string') return { value: item, label: humanizeStatus(item) }
    if (!isRecord(item)) return { value: '', label: '' }
    const statusValue = pickString(item, ['value', 'status', 'name']) ?? ''
    const label = pickString(item, ['label', 'status_label']) ?? humanizeStatus(statusValue)
    return { value: statusValue, label }
  }).filter((item) => item.value)
}

function readClaimDocuments(record: Record<string, unknown>): ClaimDocumentSlot[] {
  const raw = record.documents ?? record.expected_documents
  if (!Array.isArray(raw)) return []
  return raw.filter(isRecord).map((slot, index) => {
    const files = Array.isArray(slot.files) ? slot.files.filter(isRecord) : []
    const current = files.find((file) => file.is_current === true) ?? (files.length ? files[files.length - 1] : null)
    return {
      id: pickString(slot, ['id']) ?? String(index),
      label: pickString(slot, ['label', 'name']) ?? 'Document',
      state: pickString(slot, ['state', 'status']) ?? 'pending',
      mandatory: pickBool(slot, ['is_mandatory', 'mandatory']),
      requestNote: pickString(slot, ['request_note', 'note']),
      downloadUrl: current
        ? pickString(current, ['download_url', 'url'])
        : pickString(slot, ['download_url', 'url']),
      templateUrl: pickString(slot, ['template_url']),
      exampleUrl: pickString(slot, ['example_url']),
      fileName: current ? pickString(current, ['original_name', 'name', 'file_name']) : null,
      slotKey: pickString(slot, ['slot_key', 'key']),
      certificateInvoiceId: isRecord(slot.linked_reference) ? pickString(slot.linked_reference, ['invoice_id']) : null,
    }
  })
}

function readStatusDetailItem(item: Record<string, unknown>): StatusDetailItem | null {
  const key = pickString(item, ['key']) ?? ''
  const label = pickString(item, ['label']) ?? key
  const type = pickString(item, ['type'])
  const value = item.value
  switch (type) {
    case 'file': {
      const file = isRecord(value) ? value : null
      const fileId = pickNumber(file, ['claim_document_file_id', 'id'])
      if (fileId === null) return null
      return {
        key,
        label,
        type,
        value: {
          fileId,
          fileName: pickString(file, ['original_name', 'name']) ?? `File ${fileId}`,
          downloadUrl: pickString(file, ['download_url']),
        },
      }
    }
    case 'automated_list':
      return {
        key,
        label,
        type,
        value: (Array.isArray(value) ? value.filter(isRecord) : []).map((entry) => ({
          expectedDocumentId: pickNumber(entry, ['expected_document_id', 'id']) ?? 0,
          label: pickString(entry, ['label']) ?? '',
        })),
      }
    case 'number': {
      const amount = typeof value === 'number' ? value : Number(value)
      return Number.isFinite(amount) ? { key, label, type, value: amount } : null
    }
    case 'date':
    case 'text':
      return typeof value === 'string' || typeof value === 'number'
        ? { key, label, type, value: String(value) }
        : null
    default:
      return null
  }
}

/** Detail sections saved with a status change (`details.sections` on the API). */
export function readStatusDetails(value: unknown): StatusDetailSection[] {
  const sections = isRecord(value) && Array.isArray(value.sections) ? value.sections.filter(isRecord) : []
  return sections.map((section) => ({
    key: pickString(section, ['key']) ?? '',
    label: pickString(section, ['label']) ?? '',
    items: (Array.isArray(section.items) ? section.items.filter(isRecord) : [])
      .map(readStatusDetailItem)
      .filter((item): item is StatusDetailItem => item !== null),
  })).filter((section) => section.items.length > 0)
}

function readHistory(record: Record<string, unknown>): ClaimHistoryItem[] {
  const raw = record.status_history ?? record.histories ?? record.status_histories
  if (!Array.isArray(raw)) return []
  return raw.filter(isRecord).map((item, index) => {
    const user = isRecord(item.user) ? item.user : null
    return {
      id: pickString(item, ['id']) ?? String(index),
      fromStatus: pickString(item, ['from_status', 'from']),
      toStatus: pickString(item, ['to_status', 'to', 'status']) ?? '—',
      reason: pickString(item, ['reason']),
      reasonCode: pickString(item, ['reason_code']),
      description: pickString(item, ['description']),
      details: readStatusDetails(item.details),
      at: pickString(item, ['created_at', 'at']),
      userName: user ? pickString(user, ['name', 'full_name']) : pickString(item, ['user_name']),
    }
  })
}

function readMissingDocuments(value: unknown): MissingDocument[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord).map((item, index) => ({
    id: pickString(item, ['id']) ?? String(index),
    label: pickString(item, ['label', 'name']) ?? 'Document',
    mandatory: pickBool(item, ['is_mandatory', 'mandatory']),
  }))
}

const STATUS_FIELD_TYPES: StatusFieldType[] = ['text', 'date', 'file', 'number', 'automated_list']

/** GET claims/status-catalog → reasons per status and the description settings. */
export function normalizeStatusCatalog(body: JsonBody | null | undefined): StatusCatalog {
  const record = readRecord(body, ['catalog'])
  const statuses = Array.isArray(record?.statuses) ? record.statuses.filter(isRecord) : []
  const description = isRecord(record?.description) ? record.description : null
  const reasons: Record<string, StatusReason[]> = {}

  for (const status of statuses) {
    const value = pickString(status, ['value'])
    if (!value) continue
    reasons[value] = (Array.isArray(status.reasons) ? status.reasons.filter(isRecord) : []).map((reason) => ({
      code: pickString(reason, ['code']) ?? '',
      label: pickString(reason, ['label']) ?? '',
      sections: (Array.isArray(reason.sections) ? reason.sections.filter(isRecord) : []).map((section) => ({
        key: pickString(section, ['key']) ?? '',
        label: pickString(section, ['label']) ?? '',
        fields: (Array.isArray(section.fields) ? section.fields.filter(isRecord) : [])
          .map((field): StatusField | null => {
            const type = pickString(field, ['type']) as StatusFieldType | null
            const key = pickString(field, ['key'])
            if (!type || !key || !STATUS_FIELD_TYPES.includes(type)) return null
            return {
              type,
              key,
              label: pickString(field, ['label']) ?? key,
              required: pickBool(field, ['required']),
              placeholder: pickString(field, ['placeholder']),
              currency: pickString(field, ['currency']),
            }
          })
          .filter((field): field is StatusField => field !== null),
      })),
    })).filter((reason) => reason.code)
  }

  return {
    reasons,
    description: {
      label: pickString(description, ['label']) ?? 'Description',
      required: description ? pickBool(description, ['required'], true) : true,
      maxLength: pickNumber(description, ['max_length']) ?? 5000,
      placeholder: pickString(description, ['placeholder']) ?? 'Provide a detailed description of this status update...',
      helpText: pickString(description, ['help_text']) ?? '',
    },
  }
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item !== '')
    : []
}

/** One row of the email log, used by the claim detail and the emails list. */
function readEmailLog(row: Record<string, unknown>, index: number): ClaimEmailLog {
  const to = stringList(row.to ?? row.recipients)
  const template = pickString(row, ['template'])
  const sender = isRecord(row.sender) ? pickString(row.sender, ['name']) : null
  return {
    id: pickString(row, ['id']) ?? String(index),
    subject: pickString(row, ['subject']) ?? '(no subject)',
    recipients: to.length ? to.join(', ') : pickString(row, ['recipients', 'to']) ?? '',
    to,
    cc: stringList(row.cc),
    body: typeof row.body === 'string' ? row.body : '',
    template,
    status: pickString(row, ['status']) ?? '',
    senderName: sender,
    isAuto: template === 'acknowledgement' || sender === null,
    at: pickString(row, ['created_at', 'sent_at']),
  }
}

function readEmailsFromRecord(record: Record<string, unknown>): ClaimEmailLog[] {
  const raw = record.emails ?? record.email_logs
  return Array.isArray(raw) ? raw.filter(isRecord).map(readEmailLog) : []
}

/** The saved policy check: instalments paid out of total. Null when the claim has no gate result. */
function readClaimPremium(gate: unknown): ClaimPremium | null {
  const premium = childRecord(isRecord(gate) ? gate : null, 'premium')
  const totalCount = pickNumber(premium, ['total_count'])
  const paidCount = pickNumber(premium, ['paid_count'])
  if (totalCount === null || paidCount === null) return null

  const totalAmount = pickNumber(premium, ['total_amount']) ?? 0
  const paidAmount = pickNumber(premium, ['paid_amount']) ?? 0
  const ratio = totalAmount > 0 ? paidAmount / totalAmount : totalCount > 0 ? paidCount / totalCount : 0
  return {
    paidCount,
    totalCount,
    paidAmount,
    totalAmount,
    percent: Math.min(100, Math.max(0, Math.round(ratio * 100))),
  }
}

export function normalizeClaimDetail(body: JsonBody | null | undefined): ClaimDetail | null {
  const record = readRecord(body, ['claim'])
  const row = normalizeClaimRow(record)
  if (!record || !row) return null
  const snapshot = isRecord(record.policy) ? record.policy : isRecord(record.policy_snapshot) ? record.policy_snapshot : null
  const handler = isRecord(record.handler) ? record.handler : null
  const claimant = isRecord(record.claimant) ? record.claimant : null
  const vehicle = isRecord(record.vehicle) ? record.vehicle : null
  const externalStatus = readExternalStatus(record)
  return {
    ...row,
    status_label: externalStatus?.label ?? row.status_label,
    registration_number: row.registration_number
      ?? pickString(vehicle, ['registration_number', 'registration'])
      ?? pickString(snapshot, ['registration_number', 'registration']),
    policy_number: row.policy_number ?? pickString(snapshot, ['policy_number']),
    certificateNumber: pickString(record, ['certificate_number']) ?? pickString(snapshot, ['certificate_number']),
    handlerId: pickString(handler, ['id']) ?? pickString(record, ['handler_id']) ?? '',
    handlerEmail: handler ? pickString(handler, ['email']) : emailFrom(record, ['handler_email', 'handler']),
    customerEmail: claimant
      ? pickString(claimant, ['email'])
      : emailFrom(record, ['customer_email', 'claimant_email', 'claimant']),
    customerPhone: claimant
      ? pickString(claimant, ['phone'])
      : pickString(record, ['claimant_phone', 'customer_phone']),
    organizationName: personName(record, ['organization_name'])
      ?? personName(snapshot, ['organization_name', 'organization', 'broker_name']),
    insurerName: personName(record, ['insurer_name', 'insurer'])
      ?? personName(snapshot, ['insurer_name', 'insurer']),
    insurerClaimsEmail: pickString(record, ['insurer_email'])
      ?? emailFrom(record, ['insurer_claims_email', 'claims_email', 'insurer']),
    category: pickString(record, ['category_label', 'category']) ?? 'General',
    claimTypeName: personName(record, ['claim_type']) ?? pickString(
      isRecord(record.claim_type) ? record.claim_type : null,
      ['name'],
    ),
    claimedAmount: pickString(record, ['claimed_amount']) ?? '',
    tatDays: pickString(record, ['tat_days']) ?? '',
    notifiedToOrganizationDate: dateOnly(pickString(record, ['notified_to_organization_date'])),
    notifiedToInsurerDate: dateOnly(pickString(record, ['notified_to_insurer_date'])),
    note: pickString(record, ['note']),
    coverType: pickString(snapshot, ['cover_type']),
    currency: pickString(record, ['currency']) ?? 'KES',
    tatDaysRemaining: pickNumber(isRecord(record.tat) ? record.tat : null, ['days_remaining']),
    premium: readClaimPremium(record.gate ?? record.gate_result),
    riskNoteLabel: pickString(childRecord(isRecord(record.gate) ? record.gate : null, 'risk_note'), ['label']),
    debitNoteLabel: pickString(childRecord(isRecord(record.gate) ? record.gate : null, 'debit_note'), ['label']),
    registeredAt: pickString(record, ['created_at']),
    allowedNextStatuses: readStatusOptions(record.allowed_next_statuses ?? record.next_statuses),
    documents: readClaimDocuments(record),
    externalDocuments: readExternalDocuments(record.external_documents),
    externalStatus,
    missingDocuments: readMissingDocuments(record.missing_documents),
    history: readHistory(record),
    emails: readEmailsFromRecord(record),
    banners: readGateBanners(record.gate ?? record.gate_result),
    claimant_name: row.claimant_name
      ?? (claimant ? pickString(claimant, ['name']) : null),
    loss_date: row.loss_date ?? dateOnly(pickString(record, ['loss_date'])),
  }
}

/** Staff who can handle claims (GET claims/handlers). Used by the Handler filter. */
export type HandlerOption = {
  id: string
  name: string
  /** Claims this person is handling that are not closed yet ("14 open claims in queue"). */
  openClaims: number
}

export function normalizeHandlers(body: JsonBody | null | undefined): HandlerOption[] {
  const { rows } = readPaginated<unknown>(body, ['handlers'])
  return rows.filter(isRecord).map((row) => ({
    id: pickString(row, ['id']) ?? '',
    name: pickString(row, ['name']) ?? 'Handler',
    openClaims: numberOr(row, ['open_claims']),
  })).filter((row) => row.id)
}

export function normalizeClaimTypes(body: JsonBody | null | undefined): ClaimTypeOption[] {
  const { rows } = readPaginated<unknown>(body, ['types', 'claim_types'])
  return rows.filter(isRecord).map((row) => ({
    id: pickString(row, ['id']) ?? '',
    name: pickString(row, ['name', 'label']) ?? 'Type',
    defaultTatDays: pickNumber(row, ['default_tat_days', 'tat_days']) ?? 14,
  })).filter((row) => row.id)
}

export function readCreatedClaim(body: JsonBody | null | undefined): { claimNumber: string | null; uuid: string | null } {
  const data = isRecord(body?.data) ? body.data : null
  const claim = data && isRecord(data.claim) ? data.claim : data
  return {
    claimNumber: pickString(data, ['claim_number']) ?? pickString(claim, ['claim_number']),
    uuid: pickString(claim, ['uuid']),
  }
}

/** What the "Claim registered" screen shows. Built from the full claim the register call returns. */
export type RegisteredClaim = {
  claimNumber: string
  uuid: string | null
  /** BrokerSuite360 claim_no (BRK/CLM/...), when this claim was registered externally. */
  externalClaimNumber: string | null
  handledBy: 'acensure360' | 'brokersuite360'
  status: string | null
  statusLabel: string | null
  /** YYYY-MM-DD */
  dueDate: string | null
  claimedAmount: number | null
  currency: string
  handlerName: string | null
  claimantName: string | null
  claimantEmail: string | null
  claimTypeName: string | null
  lossDate: string | null
  notifiedOrgDate: string | null
  notifiedInsurerDate: string | null
  policyNumber: string | null
  insurerName: string | null
  /** The insurer's claims email, or null when none is set in Claims settings. */
  insurerEmail: string | null
  registration: string | null
  vehicleLabel: string | null
  /** 'have_documents' or 'no_documents' */
  documentMode: string | null
  documents: { received: number; total: number }
  /** Labels of the documents that are still missing. */
  pendingDocuments: string[]
  /** The acknowledgement email log row, or null when none was logged. */
  acknowledgement: { to: string | null; subject: string | null; sentAt: string | null; status: string | null } | null
  registeredBy: string | null
  /** ISO time the claim was created. */
  registeredAt: string | null
  /** True when files/checklist were saved in Acensure and not yet sent to BrokerSuite360. */
  documentsDeferred: boolean
}

const SATISFIED_DOCUMENT_STATES = ['linked', 'received', 'accepted']

/**
 * Reads the register response (`data.claim`, the same shape as GET claims/{uuid}).
 * Never fails: a thin response (no claim object, no number) gives "Claim saved" and empty fields,
 * so the success screen still shows.
 */
export function normalizeRegisteredClaim(body: JsonBody | null | undefined): RegisteredClaim {
  const data = isRecord(body?.data) ? body.data : null
  const claim = data && isRecord(data.claim) ? data.claim : null
  const claimNumber = pickString(data, ['claim_number']) ?? pickString(claim, ['claim_number']) ?? 'Claim saved'

  const record = claim ?? {}
  const policy = isRecord(record.policy) ? record.policy : null
  const vehicle = isRecord(record.vehicle) ? record.vehicle : null
  const claimant = isRecord(record.claimant) ? record.claimant : null
  const tat = isRecord(record.tat) ? record.tat : null
  const documents = Array.isArray(record.documents) ? record.documents.filter(isRecord) : []
  const emails = Array.isArray(record.emails) ? record.emails.filter(isRecord) : []

  const isSatisfied = (document: Record<string, unknown>) =>
    SATISFIED_DOCUMENT_STATES.includes(pickString(document, ['state']) ?? '')

  const acknowledgementRow = emails.find((row) => pickString(row, ['template']) === 'acknowledgement')
  const recipients = acknowledgementRow && Array.isArray(acknowledgementRow.to) ? acknowledgementRow.to : []

  const make = pickString(vehicle, ['make']) ?? pickString(policy, ['make'])
  const model = pickString(vehicle, ['model']) ?? pickString(policy, ['model'])

  return {
    claimNumber,
    uuid: pickString(record, ['uuid']),
    externalClaimNumber: pickString(record, ['external_claim_number']),
    handledBy: pickString(record, ['handled_by']) === 'brokersuite360' ? 'brokersuite360' : 'acensure360',
    status: pickString(record, ['status']),
    statusLabel: pickString(record, ['status_label']),
    dueDate: dateOnly(pickString(tat, ['due_date'])),
    claimedAmount: pickNumber(record, ['claimed_amount']),
    currency: pickString(record, ['currency']) ?? 'KES',
    handlerName: personName(record, ['handler']),
    claimantName: pickString(claimant, ['name']),
    claimantEmail: pickString(claimant, ['email']),
    claimTypeName: personName(record, ['claim_type']),
    lossDate: dateOnly(pickString(record, ['loss_date'])),
    notifiedOrgDate: dateOnly(pickString(record, ['notified_to_organization_date'])),
    notifiedInsurerDate: dateOnly(pickString(record, ['notified_to_insurer_date'])),
    policyNumber: pickString(policy, ['policy_number']),
    insurerName: pickString(record, ['insurer_name']),
    insurerEmail: pickString(record, ['insurer_email']),
    registration: pickString(vehicle, ['registration_number']),
    vehicleLabel: [make, model].filter(Boolean).join(' ') || null,
    documentMode: pickString(record, ['document_mode']),
    documents: {
      received: documents.filter(isSatisfied).length,
      total: documents.length,
    },
    pendingDocuments: documents
      .filter((document) => !isSatisfied(document))
      .map((document) => pickString(document, ['label']) ?? 'Document'),
    acknowledgement: acknowledgementRow
      ? {
        to: typeof recipients[0] === 'string' ? recipients[0] : null,
        subject: pickString(acknowledgementRow, ['subject']),
        sentAt: pickString(acknowledgementRow, ['created_at']),
        status: pickString(acknowledgementRow, ['status']),
      }
      : null,
    registeredBy: personName(record, ['reported_by']),
    registeredAt: pickString(record, ['created_at']),
    documentsDeferred: data?.documents_deferred === true,
  }
}

function readExternalDocuments(value: unknown): ExternalClaimDocuments | null {
  if (!isRecord(value)) return null
  const items = Array.isArray(value.items) ? value.items.filter(isRecord) : []
  const outstandingDocuments = Array.isArray(value.outstanding_documents)
    ? value.outstanding_documents.filter(isRecord)
    : []

  return {
    deferred: value.deferred === true,
    received: Array.isArray(value.received) ? value.received.map((id) => Number(id)).filter((id) => id > 0) : [],
    outstanding: Array.isArray(value.outstanding) ? value.outstanding.map((id) => Number(id)).filter((id) => id > 0) : [],
    items: items.map((item) => ({
      id: Number(item.id ?? 0),
      title: pickString(item, ['title']) ?? 'Document',
      preselected: item.preselected === true,
      state: pickString(item, ['state']) ?? 'outstanding',
      originalName: pickString(item, ['original_name']),
      downloadUrl: pickString(item, ['download_url']),
    })).filter((item) => item.id > 0),
    outstandingDocuments: outstandingDocuments.map((item) => ({
      id: Number(item.id ?? 0),
      title: pickString(item, ['title']) ?? 'Document',
    })).filter((item) => item.id > 0),
    upstreamPending: value.upstream_pending !== false,
  }
}

/** BrokerSuite360 review SLA: pending claims are flagged after 24 hours. */
export const BS360_REVIEW_FLAG_SECONDS = 24 * 60 * 60

/**
 * Read BrokerSuite360 status from GET claims/{uuid}.
 * The API sends `external_status`; this also accepts the raw claim payload if that object is missing.
 */
function readExternalStatus(record: Record<string, unknown>): ExternalClaimStatus | null {
  const handledBy = pickString(record, ['handled_by'])
  const raw = isRecord(record.external_status)
    ? record.external_status
    : (handledBy === 'brokersuite360' && isRecord(record.external_payload) ? record.external_payload : null)
  if (!raw) return null

  const nested = isRecord(raw.status) ? raw.status : null
  const waitingRaw = nested && isRecord(nested.waiting_on)
    ? nested.waiting_on
    : (isRecord(raw.waiting_on) ? raw.waiting_on : null)
  const historyRaw = Array.isArray(raw.history) ? raw.history.filter(isRecord) : []

  return {
    acknowledgementStatus: pickString(raw, ['acknowledgement_status']) ?? 'pending',
    label: pickString(raw, ['label']) ?? pickString(nested, ['label']),
    date: pickString(raw, ['date']) ?? pickString(nested, ['date']),
    waitingOn: waitingRaw
      ? {
          code: pickString(waitingRaw, ['code']),
          label: pickString(waitingRaw, ['label']),
        }
      : null,
    reviewSeconds: pickNumber(raw, ['review_seconds']),
    reviewComplete: pickBool(raw, ['review_complete']),
    rejectionReason: pickString(raw, ['rejection_reason']),
    expectedTurnaroundDays: pickNumber(raw, ['expected_turnaround_days']),
    history: historyRaw.map((item) => ({
      event: pickString(item, ['event']) ?? 'status',
      label: pickString(item, ['label']) ?? 'Update',
      date: pickString(item, ['date']),
    })),
  }
}

/** Format BrokerSuite360 wait time: 45s, 12 min, 3 h, 1 day. */
export function formatReviewWait(seconds: number | null | undefined): string | null {
  if (seconds == null || seconds < 0) return null
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`
  if (seconds < BS360_REVIEW_FLAG_SECONDS) return `${Math.floor(seconds / 3600)} h`
  const days = Math.floor(seconds / BS360_REVIEW_FLAG_SECONDS)
  return days === 1 ? '1 day' : `${days} days`
}

/** True when a pending BrokerSuite360 claim has waited 24 hours or more. */
export function isBrokerSuiteReviewOverdue(status: ExternalClaimStatus | null): boolean {
  if (!status || status.acknowledgementStatus !== 'pending') return false
  return (status.reviewSeconds ?? 0) >= BS360_REVIEW_FLAG_SECONDS
}

/**
 * Policy claims from GET claims/external/brokersuite360/claims?policy_number=.
 * Rows without a local uuid still show, but the clerk cannot open them.
 */
export function normalizePolicyClaims(body: JsonBody | null | undefined): PolicyClaimRow[] {
  const { rows } = readPaginated<unknown>(body, ['claims'])
  return rows.filter(isRecord).map((row) => {
    const uuid = pickString(row, ['uuid'])
    const waiting = isRecord(row.waiting_on) ? row.waiting_on : null
    return {
      uuid,
      claimNumber: pickString(row, ['claim_number']),
      claimNo: pickString(row, ['claim_no', 'external_claim_number']) ?? '',
      claimType: pickString(row, ['claim_type']),
      acknowledgementStatus: pickString(row, ['acknowledgement_status']),
      statusLabel: pickString(row, ['status_label', 'external_status_label']),
      waitingOnLabel: waiting ? pickString(waiting, ['label']) : pickString(row, ['waiting_on']),
      receivedAt: pickString(row, ['received_at']),
      canOpen: Boolean(uuid) && row.can_open !== false,
    }
  }).filter((row) => row.claimNo)
}

/**
 * Splits "CL-ACENTRIA-MTR-12/2026/00002" into the prefix and the part after the last dash,
 * so the screen can colour the sequence red. No dash means everything is the prefix.
 */
export function splitClaimNumber(claimNumber: string): { prefix: string; sequence: string } {
  const cut = claimNumber.lastIndexOf('-')
  if (cut === -1) return { prefix: claimNumber, sequence: '' }
  return { prefix: claimNumber.slice(0, cut + 1), sequence: claimNumber.slice(cut + 1) }
}

/** An ISO time as Nairobi date parts: { date: '2026-12-02', time: '21:14', weekday: 'Wed' }. Bad input gives null. */
export function nairobiDateTime(iso: string | null | undefined): { date: string; time: string; weekday: string } | null {
  if (!iso) return null
  const moment = new Date(iso)
  if (Number.isNaN(moment.getTime())) return null

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(moment)
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''

  return {
    date: `${pick('year')}-${pick('month')}-${pick('day')}`,
    time: `${pick('hour')}:${pick('minute')}`,
    weekday: pick('weekday'),
  }
}

/** "21:14" in Nairobi time. Empty or bad input gives "—". */
export function formatClaimTime(iso: string | null | undefined): string {
  return nairobiDateTime(iso)?.time ?? '—'
}

/** "01 Dec 2026 · 16:30" in Nairobi time. Empty or bad input gives "—". */
export function formatClaimDateTime(iso: string | null | undefined): string {
  const parts = nairobiDateTime(iso)
  return parts ? `${formatDayMonthYear(parts.date)} · ${parts.time}` : '—'
}

/** "Wed 02 Dec 2026 · 21:14" for the audit line. Empty or bad input gives "—". */
export function formatClaimStamp(iso: string | null | undefined): string {
  const parts = nairobiDateTime(iso)
  if (!parts) return '—'
  return `${parts.weekday} ${formatDayMonthYear(parts.date)} · ${parts.time}`
}

export function readCreatedTypeId(body: JsonBody | null | undefined): string | null {
  const record = readRecord(body, ['claim_type', 'type'])
  return pickString(record, ['id'])
}

/** 422 with data.requires_confirmation (+ warnings) means resubmit with confirm_warnings: true. */
export function confirmationMessage(error: unknown): string | null {
  const response = (error as { response?: { data?: unknown } })?.response?.data
  if (!isRecord(response)) return null
  const nested = isRecord(response.data) ? response.data : null
  const flagged = response.requires_confirmation === true || nested?.requires_confirmation === true
  if (!flagged) return null

  const warnings = Array.isArray(nested?.warnings)
    ? nested.warnings.filter((item): item is string => typeof item === 'string')
    : Array.isArray(response.warnings)
      ? response.warnings.filter((item): item is string => typeof item === 'string')
      : []

  if (warnings.length) return warnings.join('\n')

  return pickString(response, ['message'])
    ?? (nested ? pickString(nested, ['message']) : null)
    ?? 'Confirm to continue with this status.'
}

export function normalizeEmailLogs(body: JsonBody | null | undefined): ClaimEmailLog[] {
  const { rows } = readPaginated<unknown>(body, ['emails', 'logs'])
  return rows.filter(isRecord).map(readEmailLog)
}

export function normalizeTemplates(body: JsonBody | null | undefined): ClaimEmailTemplate[] {
  const { rows } = readPaginated<unknown>(body, ['email_templates', 'templates'])
  return rows.filter(isRecord).map((row) => {
    const type = pickString(row, ['type', 'key', 'id']) ?? ''
    return {
      type,
      label: pickString(row, ['label', 'name']) ?? humanizeStatus(type),
      subject: pickString(row, ['subject']) ?? '',
      body: pickString(row, ['body']) ?? '',
      placeholders: Array.isArray(row.placeholders)
        ? row.placeholders.filter((item): item is string => typeof item === 'string')
        : [],
      isOverride: pickBool(row, ['is_override']),
    }
  }).filter((row) => row.type)
}

export function readEmailPreview(body: JsonBody | null | undefined): EmailPreview | null {
  const record = readRecord(body, ['email_preview', 'preview', 'email'])
  if (!record) return null
  const subject = pickString(record, ['subject'])
  const message = pickString(record, ['body', 'html', 'message'])
  if (!subject && !message) return null
  const warnings = Array.isArray(record.warnings)
    ? record.warnings.filter((item): item is string => typeof item === 'string')
    : []
  return {
    subject: subject ?? '',
    body: message ?? '',
    warnings,
    insurerEmailMissing: pickBool(record, ['insurer_email_missing']),
    attachments: readEmailAttachmentOptions(record.attachments),
    selectedAttachmentIds: Array.isArray(record.selected_attachment_ids)
      ? record.selected_attachment_ids.map(Number).filter((id) => Number.isFinite(id))
      : [],
    template: pickString(record, ['template']),
  }
}

/** Flatten the preview's expected documents into their uploaded files, current files first within each document. */
function readEmailAttachmentOptions(value: unknown): EmailAttachmentOption[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord).flatMap((document) => {
    const documentLabel = pickString(document, ['label', 'name']) ?? 'Document'
    const files = Array.isArray(document.files) ? document.files.filter(isRecord) : []
    return files
      .map((file): EmailAttachmentOption | null => {
        const fileId = pickNumber(file, ['id'])
        if (fileId === null) return null
        return {
          fileId,
          documentLabel,
          fileName: pickString(file, ['original_name', 'name', 'file_name']) ?? `File ${fileId}`,
          size: pickNumber(file, ['size']) ?? 0,
          isCurrent: pickBool(file, ['is_current'], true),
        }
      })
      .filter((file): file is EmailAttachmentOption => file !== null)
      .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent))
  })
}

export function normalizeRequirements(body: JsonBody | null | undefined): ClaimDocumentRequirement[] {
  const { rows } = readPaginated<unknown>(body, ['document_requirements', 'requirements'])
  return rows.filter(isRecord).map((row) => ({
    id: pickString(row, ['id']) ?? '',
    label: pickString(row, ['label', 'name']) ?? 'Document',
    description: pickString(row, ['description']) ?? '',
    mandatory: pickBool(row, ['is_mandatory', 'mandatory']),
    allowsMultiple: pickBool(row, ['allows_multiple', 'multiple', 'multiple_files']),
    claimTypeIds: idList(row.applicable_claim_type_ids ?? row.claim_type_ids ?? row.claim_types),
    insurerOrganizationId: pickString(row, ['insurer_organization_id']),
    templateUrl: pickString(row, ['template_url']),
    exampleUrl: pickString(row, ['example_url']),
  })).filter((row) => row.id)
}

export function normalizeSettingsInsurer(body: JsonBody | null | undefined): InsurerClaimsContact | null {
  const record = readRecord(body, [])
  if (!record) return null
  const organizationId = pickString(record, ['insurer_organization_id'])
  if (!organizationId) return null
  return {
    organizationId,
    name: pickString(record, ['insurer_name', 'name']) ?? 'Insurer',
    claimsEmail: pickString(record, ['claims_email', 'email']) ?? '',
  }
}

/** Read a list of email strings from a claims_cc field (array or comma-separated string). */
function claimsCcList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string => typeof entry === 'string')
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  return []
}

export function normalizeSettingsInsurers(body: JsonBody | null | undefined): ClaimSettingsInsurers {
  const { rows } = readPaginated<unknown>(body, ['insurers'])
  const insurers = rows.filter(isRecord).map((row) => ({
    id: pickString(row, ['id', 'organization_location_id']) ?? '',
    name: pickString(row, ['name', 'organization_name']) ?? 'Insurer',
    country: pickString(row, ['country']),
    claimsEmail: pickString(row, ['claims_email']) ?? '',
    claimsCc: claimsCcList(row.claims_cc),
    requirementsCount: pickNumber(row, ['requirements_count']) ?? 0,
    openClaimsCount: pickNumber(row, ['open_claims_count']) ?? 0,
  })).filter((row) => row.id)
  const totals = isRecord(body?.data) && isRecord(body.data.totals) ? body.data.totals : {}
  return {
    insurers,
    totals: {
      insurers: pickNumber(totals, ['insurers']) ?? insurers.length,
      emailsSet: pickNumber(totals, ['emails_set']) ?? insurers.filter((row) => row.claimsEmail).length,
    },
  }
}

/** Up to three letters for an insurer avatar: "CIC General" -> "CIC", "Jubilee Allianz" -> "JA". */
export function insurerInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0]
  if (words.length === 1 || (first.length <= 4 && first === first.toUpperCase())) {
    return first.slice(0, 3).toUpperCase()
  }
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

/** When each email template goes out and who receives it. Mirrors ClaimNotifier on the API. */
export const CLAIM_TEMPLATE_META: Record<string, { trigger: string; recipient: string }> = {
  acknowledgement: { trigger: 'Claim logged', recipient: 'Claimant' },
  status_update: { trigger: 'Status change', recipient: 'Claimant' },
  document_request: { trigger: 'Documents requested', recipient: 'Claimant' },
  settlement_offer: { trigger: 'Offer recorded', recipient: 'Claimant' },
  custom: { trigger: 'Manual send', recipient: 'Claimant' },
  insurer_notification: { trigger: 'Manual send', recipient: 'Insurer' },
}

/** Merge fields the API fills in (ClaimEmailComposer::placeholders), grouped for the settings sidebar. */
export const CLAIM_MERGE_FIELD_GROUPS: { label: string; fields: string[] }[] = [
  {
    label: 'Claim',
    fields: ['claim_number', 'insurer_claim_number', 'claim_type', 'date_of_loss', 'tat_due_date', 'status', 'status_reason', 'status_description', 'status_details', 'claimed_amount', 'offer_amount'],
  },
  {
    label: 'Customer & vehicle',
    fields: ['claimant_name', 'insured_name', 'vehicle_registration', 'policy_number', 'insurer_name'],
  },
  {
    label: 'Documents & team',
    fields: ['requested_documents', 'handler_name', 'handler_email', 'handler_phone', 'organization_name'],
  },
]

export function normalizeInsurers(body: JsonBody | null | undefined): InsurerClaimsContact[] {
  const { rows } = readPaginated<unknown>(body, ['insurers', 'organizations'])
  return rows.filter(isRecord).map((row) => ({
    organizationId: pickString(row, ['organization_location_id', 'organization_id', 'id']) ?? '',
    name: pickString(row, ['organization_name', 'name']) ?? 'Insurer',
    claimsEmail: pickString(row, ['claims_email', 'email']) ?? '',
  })).filter((row) => row.organizationId)
}

export type ClaimProgressStep = {
  title: string
  hint: string
  /** done = ticked, current = what is waiting now (red ring), upcoming = grey. */
  state: 'done' | 'current' | 'upcoming'
  /** ISO time the claim first reached this step, when known. */
  at: string | null
}

/** Which statuses count as reaching each of the four steps. */
const PROGRESS_STATUSES: string[][] = [
  ['registration_hold', 'claim_notified', 'document_pending'],
  ['submitted_to_insurer', 'assessment_scheduled', 'assessment_report_received', 'under_investigation'],
  ['approved', 'declined', 'vehicle_write_off', 'repair_in_progress', 'repair_completed'],
  ['settled'],
]

/**
 * The four-step tracker in the claim banner: Notified and logged, Submitted to insurer, Decision, Settled.
 * "current" is the step the claim is waiting on, so a freshly notified claim shows step 1 ticked and step 2 current.
 */
export function claimProgress(status: string, history: ClaimHistoryItem[]): ClaimProgressStep[] {
  // Index of the last finished step (-1 = none) and the step waiting now (null = nothing left to wait for).
  const position: Record<string, { doneThrough: number; current: number | null }> = {
    registration_hold: { doneThrough: -1, current: 0 },
    claim_notified: { doneThrough: 0, current: 1 },
    document_pending: { doneThrough: 0, current: 1 },
    reopened: { doneThrough: 0, current: 1 },
    submitted_to_insurer: { doneThrough: 1, current: 2 },
    assessment_scheduled: { doneThrough: 1, current: 2 },
    assessment_report_received: { doneThrough: 1, current: 2 },
    under_investigation: { doneThrough: 1, current: 2 },
    approved: { doneThrough: 2, current: 3 },
    repair_in_progress: { doneThrough: 2, current: 3 },
    repair_completed: { doneThrough: 2, current: 3 },
    vehicle_write_off: { doneThrough: 2, current: 3 },
    declined: { doneThrough: 2, current: null },
    settled: { doneThrough: 3, current: null },
  }
  const { doneThrough, current } = position[status] ?? { doneThrough: -1, current: 0 }

  const firstReached = (statuses: string[]): string | null => {
    const times = history
      .filter((item) => statuses.includes(item.toStatus) && item.at)
      .map((item) => item.at as string)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    return times[0] ?? null
  }

  const titles = [
    'Notified & logged',
    'Submitted to insurer',
    status === 'declined'
      ? 'Declined'
      : status === 'vehicle_write_off'
        ? 'Written off'
        : ['approved', 'repair_in_progress', 'repair_completed'].includes(status) ? 'Approved' : 'Decision',
    'Closed',
  ]
  const hints = ['Registered & checked', 'Sent for review', 'Insurer outcome', 'Payment done']

  return titles.map((title, index) => ({
    title,
    hint: hints[index],
    state: index <= doneThrough ? 'done' : index === current ? 'current' : 'upcoming',
    at: index <= doneThrough || index === current ? firstReached(PROGRESS_STATUSES[index]) : null,
  }))
}

/** Later BrokerSuite360 labels that mean a decision or close, not just acknowledgement. */
const BS360_CLOSED_LABELS = ['closed', 'settled', 'paid', 'released']
const BS360_DECISION_LABELS = ['approved', 'declined', 'not accepted', 'write-off', 'written off', 'write off', 'rejected']

function labelIncludes(label: string | null, words: string[]): boolean {
  if (!label) return false
  const text = label.toLowerCase()
  return words.some((word) => text.includes(word))
}

function historyDate(status: ExternalClaimStatus | null, event: string): string | null {
  const match = status?.history.find((item) => item.event === event)
  return match?.date ?? null
}

/**
 * Four-step tracker for a BrokerSuite360 claim.
 * Pending: step 1 done, step 2 waiting on the broker.
 * Acknowledged: later labels move toward Decision / Closed.
 * Rejected: Not Accepted.
 */
export function brokersuiteClaimProgress(status: ExternalClaimStatus | null): ClaimProgressStep[] {
  const acknowledgement = status?.acknowledgementStatus ?? 'pending'
  const label = status?.label ?? null
  const waiting = status?.waitingOn?.label ?? 'Broker'
  const waitText = formatReviewWait(status?.reviewSeconds)
  const overdue = isBrokerSuiteReviewOverdue(status)
  const receivedAt = historyDate(status, 'received') ?? status?.date ?? null
  const acknowledgedAt = historyDate(status, 'acknowledged')
  const rejectedAt = historyDate(status, 'rejected')

  let doneThrough = 0
  let current: number | null = 1
  let titles = ['Notified & logged', 'Pending acknowledgement', 'Decision', 'Closed']
  let hints = [
    'Claim received',
    waitText ? `Waiting on ${waiting} · ${waitText}` : `Waiting on ${waiting}`,
    'Insurer outcome',
    'Payment done',
  ]

  if (acknowledgement === 'rejected') {
    doneThrough = 2
    current = null
    titles = ['Notified & logged', 'Submitted to insurer', 'Not Accepted', 'Closed']
    hints = ['Claim received', 'Reviewed', status?.rejectionReason ?? 'Not accepted', '—']
  } else if (acknowledgement === 'acknowledged') {
    titles = ['Notified & logged', 'Submitted to insurer', 'Decision', 'Closed']
    const waitingHint = `Waiting on ${waiting}`
    if (labelIncludes(label, BS360_CLOSED_LABELS)) {
      doneThrough = 3
      current = null
      titles[2] = label ?? 'Decision'
      hints = ['Claim received', label ?? 'Acknowledged', 'Insurer outcome', label ?? 'Closed']
    } else if (labelIncludes(label, BS360_DECISION_LABELS)) {
      doneThrough = 2
      current = 3
      titles[2] = label ?? 'Decision'
      hints = ['Claim received', 'Acknowledged', label ?? 'Insurer outcome', waitingHint]
    } else {
      doneThrough = 1
      current = 2
      titles[1] = label ?? 'Acknowledged'
      hints = ['Claim received', label ?? 'Acknowledged', waitingHint, 'Payment done']
    }
  }

  if (overdue && acknowledgement === 'pending') {
    hints[1] = `${hints[1]} · Over 24 hours`
  }

  const times = [receivedAt, acknowledgedAt ?? (acknowledgement !== 'pending' ? status?.date ?? null : null), rejectedAt ?? (acknowledgement === 'rejected' ? status?.date ?? null : null), null]

  return titles.map((title, index) => ({
    title,
    hint: hints[index],
    state: index <= doneThrough ? 'done' : index === current ? 'current' : 'upcoming',
    at: index <= doneThrough || index === current ? times[index] : null,
  }))
}

const SATISFIED_SLOT_STATES = ['linked', 'received', 'accepted']

export type ClaimDocumentsProgress = {
  /** Slots with a file on record (linked from the policy, received or accepted). */
  linked: number
  total: number
  /** 0-100 */
  percent: number
  /** Slots with no file and no open request, which a clerk can ask the client for. */
  toRequest: ClaimDocumentSlot[]
}

export function isDocumentSatisfied(slot: ClaimDocumentSlot): boolean {
  return SATISFIED_SLOT_STATES.includes(slot.state)
}

/** "3 of 7 documents linked" and the slots that can still be requested. */
export function documentsProgress(documents: ClaimDocumentSlot[]): ClaimDocumentsProgress {
  const linked = documents.filter(isDocumentSatisfied).length
  return {
    linked,
    total: documents.length,
    percent: documents.length > 0 ? Math.round((linked / documents.length) * 100) : 0,
    toRequest: documents.filter((slot) => slot.state === 'pending' || slot.state === 'rejected'),
  }
}

/** Counters above the sent emails list. */
export function emailLogCounts(logs: ClaimEmailLog[]): { delivered: number; queued: number; failed: number } {
  return {
    delivered: logs.filter((log) => log.status === 'sent').length,
    queued: logs.filter((log) => log.status === 'queued').length,
    failed: logs.filter((log) => log.status === 'failed').length,
  }
}

export function formatClaimAmount(value: string | null | undefined): string {
  if (!value) return '—'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return value
  return amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// ---------------------------------------------------------------------------
// Claims dashboard (GET claims/dashboard)
// ---------------------------------------------------------------------------

/** Pipeline stages, in the order the API sends them. Matches ClaimDashboardService::STAGES. */
export type DashboardStageKey =
  | 'registration_hold'
  | 'claim_notified'
  | 'document_pending'
  | 'submitted_to_insurer'
  | 'assessment_scheduled'
  | 'assessment_report_received'
  | 'under_investigation'
  | 'approved'
  | 'repair_in_progress'
  | 'repair_completed'
  | 'vehicle_write_off'

export type DashboardStage = {
  key: DashboardStageKey
  label: string
  count: number
  overdue: number
  amount: number
}

export type DashboardAttentionSeverity = 'critical' | 'warning' | 'info'

/** One row of "Needs attention". `filter` is the query string to open the claims table with. */
export type DashboardAttention = {
  key: string
  severity: DashboardAttentionSeverity
  title: string
  detail: string
  count: number
  actionLabel: string
  /** 'claims' filters the table on this page; 'settings' opens the claims settings screen. */
  target: 'claims' | 'settings'
  filter: Record<string, string> | null
}

export type DashboardWeek = { weekStart: string; count: number; amount: number }

export type ClaimsDashboard = {
  currency: string
  header: { open: number; dueThisWeek: number; myQueue: number }
  openClaims: { count: number; newThisWeek: number; insurers: number }
  exposure: {
    amount: number
    largest: { claimNumber: string; registration: string | null; amount: number } | null
  }
  overdue: { pastSla: number; dueSoon: number; dueSoonDays: number }
  settlement: { averageDays: number | null; targetDays: number | null; settledCount: number }
  weekly: DashboardWeek[]
  pipeline: DashboardStage[]
  attention: DashboardAttention[]
  byLossType: { label: string; count: number }[]
}

function numberOr(record: Record<string, unknown> | null, keys: string[], fallback = 0): number {
  return pickNumber(record, keys) ?? fallback
}

function childRecord(record: Record<string, unknown> | null, key: string): Record<string, unknown> | null {
  const value = record?.[key]
  return isRecord(value) ? value : null
}

function recordList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : []
}

/** Turns the API body into camelCase types the page can use. Missing values become 0 / null / []. */
export function normalizeClaimsDashboard(body: JsonBody | null | undefined): ClaimsDashboard | null {
  const data = readRecord(body, [])
  if (!data) return null

  const header = childRecord(data, 'header')
  const kpis = childRecord(data, 'kpis')
  const openClaims = childRecord(kpis, 'open_claims')
  const exposure = childRecord(kpis, 'exposure')
  const largest = childRecord(exposure, 'largest')
  const overdue = childRecord(kpis, 'overdue')
  const settlement = childRecord(kpis, 'settlement')

  return {
    currency: pickString(data, ['currency']) ?? 'KES',
    header: {
      open: numberOr(header, ['open']),
      dueThisWeek: numberOr(header, ['due_this_week']),
      myQueue: numberOr(header, ['my_queue']),
    },
    openClaims: {
      count: numberOr(openClaims, ['count']),
      newThisWeek: numberOr(openClaims, ['new_this_week']),
      insurers: numberOr(openClaims, ['insurers']),
    },
    exposure: {
      amount: numberOr(exposure, ['amount']),
      largest: largest
        ? {
            claimNumber: pickString(largest, ['claim_number']) ?? '—',
            registration: pickString(largest, ['registration_number']),
            amount: numberOr(largest, ['amount']),
          }
        : null,
    },
    overdue: {
      pastSla: numberOr(overdue, ['past_sla']),
      dueSoon: numberOr(overdue, ['due_soon']),
      dueSoonDays: numberOr(overdue, ['due_soon_days'], TAT_WARNING_DAYS),
    },
    settlement: {
      averageDays: pickNumber(settlement, ['average_days']),
      targetDays: pickNumber(settlement, ['target_days']),
      settledCount: numberOr(settlement, ['settled_count']),
    },
    weekly: recordList(data.weekly).map((week) => ({
      weekStart: pickString(week, ['week_start']) ?? '',
      count: numberOr(week, ['count']),
      amount: numberOr(week, ['amount']),
    })),
    pipeline: recordList(data.pipeline).map((stage) => ({
      key: (pickString(stage, ['key']) ?? 'claim_notified') as DashboardStageKey,
      label: pickString(stage, ['label']) ?? '',
      count: numberOr(stage, ['count']),
      overdue: numberOr(stage, ['overdue']),
      amount: numberOr(stage, ['amount']),
    })),
    attention: recordList(data.attention).map((item) => {
      const action = childRecord(item, 'action')
      const filter = childRecord(action, 'filter')
      const severity = pickString(item, ['severity'])
      return {
        key: pickString(item, ['key']) ?? '',
        severity: severity === 'critical' || severity === 'warning' ? severity : 'info',
        title: pickString(item, ['title']) ?? '',
        detail: pickString(item, ['detail']) ?? '',
        count: numberOr(item, ['count']),
        actionLabel: pickString(action, ['label']) ?? 'Open',
        target: pickString(action, ['target']) === 'settings' ? 'settings' : 'claims',
        filter: filter
          ? Object.fromEntries(Object.entries(filter).map(([key, value]) => [key, String(value)]))
          : null,
      }
    }),
    byLossType: recordList(data.by_loss_type).map((slice) => ({
      label: pickString(slice, ['label']) ?? 'Other',
      count: numberOr(slice, ['count']),
    })),
  }
}

/** The extra fields the dashboard table shows on top of a normal claim row. */
export type DashboardClaimRow = ClaimListRow & {
  claimType: string | null
  /** Claimed amount (the "estimated loss" column). */
  estLoss: number | null
  currency: string
  insurerName: string | null
  documentsReceived: number
  documentsTotal: number
  /** Days until the due date. Negative = days late. null when there is no due date. */
  daysRemaining: number | null
}

export function normalizeDashboardClaimRow(raw: unknown): DashboardClaimRow | null {
  const row = normalizeClaimRow(raw)
  if (!row || !isRecord(raw)) return null
  const documents = childRecord(raw, 'documents')
  const tat = childRecord(raw, 'tat')
  return {
    ...row,
    claimType: pickString(raw, ['claim_type']),
    estLoss: pickNumber(raw, ['claimed_amount']),
    currency: pickString(raw, ['currency']) ?? 'KES',
    insurerName: pickString(raw, ['insurer_name']),
    documentsReceived: numberOr(documents, ['received']),
    documentsTotal: numberOr(documents, ['total']),
    daysRemaining: pickNumber(tat, ['days_remaining']),
  }
}

// ---------------------------------------------------------------------------
// All claims list summary (GET claims?summary=1 -> body.summary)
// ---------------------------------------------------------------------------

export type ClaimQuickView = 'all_open' | 'mine' | 'overdue' | 'due_this_week' | 'over_1m'

export type ClaimsListSummary = {
  hero: {
    organizationName: string | null
    open: number
    exposure: number
    overdue: number
    closed30d: number
    currency: string
  }
  /** How many open claims each quick view would show (ignores the other filters). */
  quickViews: Record<ClaimQuickView, number>
  /** Counts per stage, respecting every filter except stage and status. */
  stages: DashboardStage[]
  insurers: { id: string; name: string }[]
}

export function normalizeClaimsListSummary(body: JsonBody | null | undefined): ClaimsListSummary | null {
  const summary = isRecord(body?.summary) ? body.summary : null
  if (!summary) return null

  const hero = childRecord(summary, 'hero')
  const quick = childRecord(summary, 'quick_views')
  const filters = childRecord(summary, 'filters')

  return {
    hero: {
      organizationName: pickString(hero, ['organization_name']),
      open: numberOr(hero, ['open']),
      exposure: numberOr(hero, ['exposure']),
      overdue: numberOr(hero, ['overdue']),
      closed30d: numberOr(hero, ['closed_30d']),
      currency: pickString(hero, ['currency']) ?? 'KES',
    },
    quickViews: {
      all_open: numberOr(quick, ['all_open']),
      mine: numberOr(quick, ['mine']),
      overdue: numberOr(quick, ['overdue']),
      due_this_week: numberOr(quick, ['due_this_week']),
      over_1m: numberOr(quick, ['over_1m']),
    },
    stages: recordList(summary.stages).map((stage) => ({
      key: (pickString(stage, ['key']) ?? 'claim_notified') as DashboardStageKey,
      label: pickString(stage, ['label']) ?? '',
      count: numberOr(stage, ['count']),
      overdue: numberOr(stage, ['overdue']),
      amount: numberOr(stage, ['amount']),
    })),
    insurers: recordList(filters?.insurers).map((insurer) => ({
      id: pickString(insurer, ['id']) ?? '',
      name: pickString(insurer, ['name']) ?? 'Insurer',
    })).filter((insurer) => insurer.id),
  }
}

/** "KES 2,000,000" — whole shillings, grouped with commas. */
export function formatKes(value: number | null | undefined, currency = 'KES'): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${currency} ${Math.round(value).toLocaleString('en-KE')}`
}

/** Short form for big numbers: 38400000 -> "38.4M", 3450000 -> "3.45M", 9200 -> "9.2K". */
export function formatCompactAmount(value: number): string {
  const abs = Math.abs(value)
  const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)))
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000, 1)}B`
  if (abs >= 1_000_000) return `${trim(value / 1_000_000, abs >= 10_000_000 ? 1 : 2)}M`
  if (abs >= 1_000) return `${trim(value / 1_000, 1)}K`
  return String(Math.round(value))
}

export type SearchTermKind = 'email' | 'registration' | 'policy'

export const SEARCH_TERM_LABELS: Record<SearchTermKind, string> = {
  email: 'email',
  registration: 'vehicle registration',
  policy: 'policy number',
}

/**
 * Guesses what the clerk typed, only to show the "Detected: ..." chip.
 * The API still searches all three at once (search_by=any), so a wrong guess is harmless.
 */
export function detectSearchTerm(raw: string): SearchTermKind | null {
  const term = raw.trim()
  if (!term) return null
  if (term.includes('@')) return 'email'
  // Kenyan plates: 2-3 letters, 3-4 digits, optional letter (KDP 936S, GK 123A).
  if (/^[A-Z]{2,3}\d{3,4}[A-Z]?$/.test(normalizeRegistration(term))) return 'registration'
  // Anything else with a digit looks like a policy / certificate / quote number.
  if (/\d/.test(term) && term.length >= 4) return 'policy'
  return null
}

// ---------------------------------------------------------------------------
// Search results helpers (pure functions, easy to unit test)
// ---------------------------------------------------------------------------

const MS_PER_DAY = 86_400_000
const MONTH_ABBREVIATIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-31" -> number of whole days since 1970-01-01 (UTC), so dates can be subtracted safely. */
function dayNumber(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate)
  if (!match) return null
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / MS_PER_DAY
}

/** "2026-12-31" -> "31 Dec 2026". Empty or bad input gives "—". */
export function formatDayMonthYear(isoDate: string | null | undefined): string {
  const match = isoDate ? /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate) : null
  if (!match) return '—'
  return `${match[3]} ${MONTH_ABBREVIATIONS[Number(match[2]) - 1]} ${match[1]}`
}

export type CoverProgress = {
  /** Length of the cover in days, both ends counted. */
  totalDays: number
  /** Which day of the cover today is (1 = first day). Clamped to 1..totalDays. */
  currentDay: number
  /** Days until the cover ends. 0 on the last day, negative once ended. */
  daysLeft: number
  /** 0-100, for the progress bar. */
  percent: number
}

/** How far into the cover period today is: "Day 336 of 364", "28 days left". */
export function coverProgress(
  from: string | null | undefined,
  to: string | null | undefined,
  today = todayInNairobi(),
): CoverProgress | null {
  const start = from ? dayNumber(from) : null
  const end = to ? dayNumber(to) : null
  const now = dayNumber(today)
  if (start === null || end === null || now === null || end < start) return null

  const totalDays = end - start + 1
  const currentDay = Math.min(Math.max(now - start + 1, 1), totalDays)
  return {
    totalDays,
    currentDay,
    daysLeft: end - now,
    percent: Math.round((currentDay / totalDays) * 100),
  }
}

export type CoverState = 'active' | 'upcoming' | 'expired' | 'overlaps' | 'cancelled' | 'inactive'

/** Turns the API status on a search hit into one of the states the cards and timeline draw. */
export function coverStateOf(hit: Pick<PolicySearchHit, 'canRegister' | 'status'>): CoverState {
  if (hit.canRegister) return 'active'
  switch (hit.status) {
    case 'pending':
      return 'upcoming'
    case 'overlaps':
      return 'overlaps'
    case 'cancelled':
      return 'cancelled'
    case 'inactive':
      return 'inactive'
    case 'active':
      return 'active'
    default:
      return 'expired'
  }
}

/** One-line reason shown on the "Other policies" list: "Cover starts 31 Dec 2026". */
export function coverStateNote(hit: PolicySearchHit): string {
  switch (coverStateOf(hit)) {
    case 'upcoming':
      return `Cover starts ${formatDayMonthYear(hit.coverFrom)}`
    case 'expired':
      return `Cover ended ${formatDayMonthYear(hit.coverTo)}`
    case 'overlaps':
      return hit.reason ?? 'Overlaps the cover in force'
    case 'cancelled':
      return 'Cover was cancelled'
    case 'inactive':
      return 'Cover is not active'
    default:
      return 'Cover is active'
  }
}

/** The vehicle this hit is about: the one on the displayed cover, else the first. */
export function hitVehicle(hit: PolicySearchHit): PolicyVehicle | null {
  return hit.vehicles.find((vehicle) => vehicle.certificateId === hit.certificateId)
    ?? hit.vehicles.find((vehicle) => vehicle.preselected)
    ?? hit.vehicles[0]
    ?? null
}

export type SearchResultsSummary = {
  found: number
  /** Covers that can take a claim today. */
  activeToday: number
  /** Open claims across the distinct vehicles found (a vehicle shared by several covers counts once). */
  openClaims: number
}

export function summarizeSearchHits(hits: PolicySearchHit[]): SearchResultsSummary {
  const openByVehicle = new Map<string, number>()
  for (const hit of hits) {
    openByVehicle.set(hit.vehicleId ?? `cover:${hit.certificateId}`, hit.claims.open)
  }
  return {
    found: hits.length,
    activeToday: hits.filter((hit) => hit.canRegister).length,
    openClaims: [...openByVehicle.values()].reduce((sum, open) => sum + open, 0),
  }
}

export type TimelineBar = {
  certificateId: string
  label: string
  state: CoverState
  /** Position and width as percentages of the timeline, ready for CSS. */
  leftPercent: number
  widthPercent: number
}

export type CoverTimeline = {
  months: { label: string; leftPercent: number }[]
  todayPercent: number
  bars: TimelineBar[]
}

/** First day of the month (UTC day number) for a day number. */
function monthStart(day: number, offsetMonths = 0): number {
  const date = new Date(day * MS_PER_DAY)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offsetMonths, 1) / MS_PER_DAY
}

/**
 * Lays the covers out on a month axis. The axis starts at the first month with a cover (or today)
 * and ends after the last one. Returns null when no hit has usable dates.
 */
export function buildCoverTimeline(hits: PolicySearchHit[], today = todayInNairobi()): CoverTimeline | null {
  const todayDay = dayNumber(today)
  const dated = hits.flatMap((hit) => {
    const start = hit.coverFrom ? dayNumber(hit.coverFrom) : null
    const end = hit.coverTo ? dayNumber(hit.coverTo) : null
    return start !== null && end !== null && end >= start ? [{ hit, start, end }] : []
  })
  if (todayDay === null || dated.length === 0) return null

  const first = Math.min(todayDay, ...dated.map((row) => row.start))
  const last = Math.max(todayDay, ...dated.map((row) => row.end))
  const axisStart = monthStart(first)
  const axisEnd = monthStart(last, 1)
  const span = axisEnd - axisStart
  const percentOf = (day: number) => ((day - axisStart) / span) * 100

  const months: CoverTimeline['months'] = []
  for (let cursor = axisStart; cursor < axisEnd; cursor = monthStart(cursor, 1)) {
    months.push({
      label: MONTH_ABBREVIATIONS[new Date(cursor * MS_PER_DAY).getUTCMonth()],
      leftPercent: percentOf(cursor),
    })
  }

  return {
    months,
    todayPercent: percentOf(todayDay),
    bars: dated.map(({ hit, start, end }) => ({
      certificateId: hit.certificateId,
      label: hit.policyNumber ?? hit.certificateNumber ?? `Cover ${hit.certificateId}`,
      state: coverStateOf(hit),
      leftPercent: percentOf(start),
      widthPercent: ((end - start + 1) / span) * 100,
    })),
  }
}
