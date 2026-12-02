import type { PolicyDocumentSlot, PolicySnapshot } from '@/utils/claims'
import type { ClaimRegisterValues } from '../claims-schema'

// Plain functions used by the register screens. No React in here, so they are easy to unit test.

/** The fields a clerk must fill before "Continue to documents" works. */
const REQUIRED_FIELDS: (keyof ClaimRegisterValues)[] = [
  'vehicle_id',
  'claimant_name',
  'claimant_email',
  'claimant_phone',
  'reported_by_user_id',
  'handler_id',
  'claim_type_id',
  'tat_days',
  'loss_date',
  'notified_to_organization_date',
  'notified_to_insurer_date',
]

/** How many required fields are still empty. Drives "1 field left to complete". */
export function countMissingRequired(values: Partial<ClaimRegisterValues>): number {
  return REQUIRED_FIELDS.filter((field) => !String(values[field] ?? '').trim()).length
}

/** "Josh Minga" -> "JM". One word gives one letter. Empty gives "?". */
export function handlerInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

export type ClaimTypeIconKey = 'accident' | 'flood' | 'theft' | 'windscreen' | 'fire' | 'default'

/** Picks which icon a claim type chip shows, from the type name. Custom types get the default icon. */
export function claimTypeIconKey(name: string): ClaimTypeIconKey {
  const text = name.toLowerCase()
  if (text.includes('flood')) return 'flood'
  if (text.includes('theft')) return 'theft'
  if (text.includes('windscreen')) return 'windscreen'
  if (text.includes('fire')) return 'fire'
  if (text.includes('accident') || text.includes('damage') || text.includes('collision')) return 'accident'
  return 'default'
}

/** Whole days from one YYYY-MM-DD date to another ("2026-11-30" to "2026-12-01" is 1). Null if either is bad. */
export function daysBetween(from: string, to: string): number | null {
  const parse = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
    return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
  }
  const start = parse(from)
  const end = parse(to)
  return start === null || end === null ? null : Math.round((end - start) / 86_400_000)
}

/** 2_400_000 bytes -> "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`
  return `${bytes} B`
}

export type DocumentReadiness = {
  /** Every slot on the checklist. */
  total: number
  /** Already on the policy (certificate, ID, logbook). */
  attached: number
  /** Files the clerk picked just now. */
  uploaded: number
  /** attached + uploaded. */
  ready: number
  /** Still missing, to be asked from the client. */
  requested: number
  /** The valuation report: it comes later from the valuer, not from the client. */
  valuer: number
}

/**
 * Sorts the checklist into "have it", "ask the client" and "valuer later".
 * With document_mode = no_documents nothing counts as uploaded, so picked files are ignored.
 */
export function documentReadiness(
  slots: PolicyDocumentSlot[],
  files: Record<string, File | null>,
  mode: ClaimRegisterValues['document_mode'],
): DocumentReadiness {
  let attached = 0
  let uploaded = 0
  let requested = 0
  let valuer = 0

  for (const slot of slots) {
    if (slot.found) {
      attached += 1
    } else if (mode === 'have_documents' && files[slot.key]) {
      uploaded += 1
    } else if (slot.key === 'valuation_report') {
      valuer += 1
    } else {
      requested += 1
    }
  }

  return { total: slots.length, attached, uploaded, ready: attached + uploaded, requested, valuer }
}

export function emptyRegisterValues(policy: PolicySnapshot, userId?: number): ClaimRegisterValues {
  return {
    vehicle_id: policy.selectedVehicleId ?? '',
    claimant_name: policy.customerName ?? '',
    claimant_email: policy.customerEmail ?? '',
    claimant_phone: policy.customerPhone ?? '',
    reported_by_user_id: userId ? String(userId) : '',
    handler_id: '',
    category: 'general',
    claim_type_id: '',
    tat_days: '',
    claimed_amount: '',
    loss_date: '',
    notified_to_organization_date: '',
    notified_to_insurer_date: '',
    note: '',
    document_mode: 'have_documents',
  }
}

/** The multipart body for POST claims. Files only go out when the clerk said they have documents. */
export function buildClaimFormData(
  values: ClaimRegisterValues,
  certificateId: string,
  files: Record<string, File | null>,
): FormData {
  const formData = new FormData()
  formData.append('certificate_id', certificateId)
  formData.append('vehicle_id', values.vehicle_id)
  formData.append('claimant_name', values.claimant_name.trim())
  formData.append('claimant_email', values.claimant_email.trim())
  formData.append('claimant_phone', values.claimant_phone.trim())
  formData.append('reported_by_user_id', values.reported_by_user_id)
  formData.append('handler_id', values.handler_id)
  formData.append('category', 'general')
  formData.append('claim_type_id', values.claim_type_id)
  formData.append('tat_days', values.tat_days)
  const amount = values.claimed_amount.trim().replace(/,/g, '')
  if (amount !== '') {
    formData.append('claimed_amount', amount)
  }
  formData.append('loss_date', values.loss_date)
  formData.append('notified_to_organization_date', values.notified_to_organization_date)
  formData.append('notified_to_insurer_date', values.notified_to_insurer_date)
  formData.append('note', values.note ?? '')
  formData.append('document_mode', values.document_mode)
  if (values.document_mode === 'have_documents') {
    Object.entries(files).forEach(([key, file]) => {
      if (file) formData.append(`files[${key}]`, file)
    })
  }
  return formData
}

// ---------------------------------------------------------------------------
// Draft storage (browser only, like a cookie that stays on this computer)
// ---------------------------------------------------------------------------

export type ClaimDraft = {
  values: ClaimRegisterValues
  /** ISO time of the last save. */
  savedAt: string
}

/** Starting values: a saved draft on top of the policy defaults, so new fields in future versions still get a value. */
export function initialRegisterValues(policy: PolicySnapshot, userId: number | undefined, key: string): ClaimRegisterValues {
  return { ...emptyRegisterValues(policy, userId), ...readDraft(key)?.values }
}

/** One draft per organisation + cover + vehicle, so two policies never overwrite each other. */
export function draftKey(parts: { locationId?: string | null; certificateId: string; vehicleId?: string | null }): string {
  return ['claims-draft', parts.locationId || 'own', parts.certificateId, parts.vehicleId || 'any'].join(':')
}

export function readDraft(key: string): ClaimDraft | null {
  try {
    const raw = localStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (
      parsed
      && typeof parsed === 'object'
      && typeof (parsed as ClaimDraft).savedAt === 'string'
      && typeof (parsed as ClaimDraft).values === 'object'
      && (parsed as ClaimDraft).values !== null
    ) {
      return parsed as ClaimDraft
    }
  } catch {
    // Blocked storage or bad JSON: act as if there is no draft.
  }
  return null
}

export function writeDraft(key: string, values: ClaimRegisterValues, now = new Date()): ClaimDraft | null {
  const draft: ClaimDraft = { values, savedAt: now.toISOString() }
  try {
    localStorage.setItem(key, JSON.stringify(draft))
    return draft
  } catch {
    return null
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing to clear.
  }
}

/** "13:52" in the clerk's own timezone, for the "Draft autosaved 13:52" badge. */
export function formatDraftTime(savedAt: string): string {
  const date = new Date(savedAt)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
