import { z } from 'zod'
import {
  CLAIM_NOTE_WORD_LIMIT,
  compactPolicyNumber,
  countWords,
  normalizeRegistration,
  todayInNairobi,
  type PolicySearchHit,
} from '@/utils/claims'

/** One vehicle returned by BrokerSuite360 search, already flattened for the UI. */
export type Bs360Vehicle = {
  riskId: number
  registrationNo: string
  make: string | null
  model: string | null
  insuredName: string | null
  clientEmail: string | null
  canRegister: boolean
  coverFrom: string | null
  coverTo: string | null
  underwriter: string | null
  policyNumber: string | null
  manufactureYear: number | null
  sumInsured: number | null
  className: string | null
  coverStatus: string | null
  claimTypes: { id: number; name: string; turnaroundDays: number | null }[]
  documents: Bs360ChecklistDocument[]
}

/** One checklist row from BrokerSuite360 search (`documents[]`). */
export type Bs360ChecklistDocument = {
  id: number
  title: string
  preselected: boolean
}

/** Clerk choice for a checklist row that is not already on file. */
export type Bs360DocumentChoice = 'attach' | 'later'

export const BS360_DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.png,.jpg,.jpeg'
export const BS360_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024

/** Local Acensure cover used by the register API (`certificate_id`). */
export type AcensureCertificateMatch = {
  certificateId: string
  vehicleId: string | null
}

export type Bs360RegisterValues = {
  claim_type_id: string
  claimant: string
  reported_by: string
  clientemail: string
  loss_date: string
  date_notify_broker: string
  loss_desc: string
}

/** True when the email is non-empty and looks like a real address. */
export function looksLikeEmail(value: string): boolean {
  return z.string().email().safeParse(value.trim()).success
}

/** Prefill is locked only when BrokerSuite360 already sent a usable value. */
export function shouldLockPrefill(value: string | null | undefined, kind: 'text' | 'email' = 'text'): boolean {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return false
  if (kind === 'email') return looksLikeEmail(trimmed)
  return true
}

/**
 * Date-of-loss window for a BrokerSuite360 vehicle: cover start/end, never after today.
 * Returns null when there is no overlap (the clerk cannot file a claim).
 */
export function bs360LossDateBounds(input: {
  coverFrom?: string | null
  coverTo?: string | null
  today?: string
}): { min: string; max: string } | null {
  const today = input.today ?? todayInNairobi()
  const coverFrom = input.coverFrom?.slice(0, 10) ?? null
  const coverTo = input.coverTo?.slice(0, 10) ?? null
  if (!coverFrom || !coverTo) return null

  const max = coverTo < today ? coverTo : today
  if (coverFrom > max) return null
  return { min: coverFrom, max }
}

/**
 * Find the issued Acensure cover that matches this BrokerSuite360 policy + plate.
 * Isolated so a later ID-number picker can replace this lookup without touching the form.
 */
export function matchAcensureCertificate(
  hits: PolicySearchHit[],
  policyNumber: string,
  plate: string,
): AcensureCertificateMatch | null {
  const wantPolicy = compactPolicyNumber(policyNumber)
  const wantPlate = normalizeRegistration(plate)

  for (const hit of hits) {
    if (!hit.canRegister) continue
    const hitPolicy = hit.policyNumber ? compactPolicyNumber(hit.policyNumber) : ''
    if (wantPolicy && hitPolicy && hitPolicy !== wantPolicy) continue

    const vehicle = hit.vehicles.find((row) => (
      row.registrationNumber != null
      && normalizeRegistration(row.registrationNumber) === wantPlate
    ))
    const hitPlate = hit.registration ? normalizeRegistration(hit.registration) : ''
    if (!vehicle && hitPlate !== wantPlate) continue

    return {
      certificateId: vehicle?.certificateId ?? hit.certificateId,
      vehicleId: vehicle?.id ?? hit.vehicleId,
    }
  }

  return null
}

/**
 * Shape the BrokerSuite360 search hit like the dashboard PolicyCard/ClientCard.
 * This keeps the summary on BrokerSuite360 data instead of looking up Acensure covers.
 */
export function policyHitFromBs360Vehicle(vehicle: Bs360Vehicle, fallbackPolicy: string): PolicySearchHit {
  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(' ')
  const active = vehicle.canRegister

  return {
    certificateId: `bs360-${vehicle.riskId}`,
    invoiceId: null,
    purchaseId: null,
    registration: vehicle.registrationNo || null,
    policyNumber: vehicle.policyNumber ?? fallbackPolicy,
    certificateNumber: null,
    insuredName: vehicle.insuredName,
    insuredEmail: vehicle.clientEmail,
    insurerName: vehicle.underwriter,
    coverFrom: vehicle.coverFrom,
    coverTo: vehicle.coverTo,
    status: active ? 'active' : 'inactive',
    winnerCertificateId: null,
    vehicleId: String(vehicle.riskId),
    vehicleYear: vehicle.manufactureYear,
    coverType: null,
    vehicleClass: vehicle.className,
    sumInsured: vehicle.sumInsured,
    premium: null,
    policiesOnRecord: 1,
    claims: { total: 0, open: 0, lastStatus: null, lastStatusLabel: null },
    vehicles: [{
      id: String(vehicle.riskId),
      label: makeModel || vehicle.registrationNo,
      registrationNumber: vehicle.registrationNo || null,
      make: vehicle.make,
      model: vehicle.model,
      preselected: true,
      certificateId: null,
      canRegister: vehicle.canRegister,
      reason: vehicle.canRegister ? null : 'BrokerSuite360 says this risk is not ready for claims.',
    }],
    canRegister: vehicle.canRegister,
    statusLabel: vehicle.coverStatus ?? (active ? 'Active' : 'Not ready'),
    reason: vehicle.canRegister ? null : 'BrokerSuite360 says this risk is not ready for claims.',
  }
}

/** Starting values: BS360 insured/email, reporter defaults to the clerk, dates to today when allowed. */
export function initialBs360RegisterValues(
  vehicle: Bs360Vehicle,
  reporterName: string | null | undefined,
): Bs360RegisterValues {
  const today = todayInNairobi()
  const window = bs360LossDateBounds({ coverFrom: vehicle.coverFrom, coverTo: vehicle.coverTo, today })
  const lossDate = window && today >= window.min && today <= window.max ? today : (window?.max ?? '')
  const claimant = vehicle.insuredName?.trim() ?? ''

  return {
    claim_type_id: '',
    claimant,
    reported_by: claimant || reporterName?.trim() || '',
    clientemail: vehicle.clientEmail?.trim() ?? '',
    loss_date: lossDate,
    date_notify_broker: today,
    loss_desc: '',
  }
}

export function makeBs360RegisterSchema(bounds: {
  coverFrom?: string | null
  coverTo?: string | null
}) {
  return z.object({
    claim_type_id: z.string().min(1, 'Choose a claim type'),
    claimant: z.string().trim().min(1, 'Enter the claimant'),
    reported_by: z.string().trim().min(1, 'Enter who reported the claim'),
    clientemail: z.string().trim().email('Enter a valid email'),
    loss_date: z.string().min(1, 'Enter the date of loss'),
    date_notify_broker: z.string().min(1, 'Enter the date notified to the broker'),
    loss_desc: z
      .string()
      .trim()
      .min(1, 'Describe the loss')
      .max(5000, 'Description is too long')
      .refine(
        (value) => countWords(value) <= CLAIM_NOTE_WORD_LIMIT,
        `Description is limited to ${CLAIM_NOTE_WORD_LIMIT} words`,
      ),
  }).superRefine((data, ctx) => {
    const window = bs360LossDateBounds({
      coverFrom: bounds.coverFrom,
      coverTo: bounds.coverTo,
    })
    if (!window) {
      ctx.addIssue({
        code: 'custom',
        message: 'This cover has no date window for a claim.',
        path: ['loss_date'],
      })
      return
    }
    if (data.loss_date && (data.loss_date < window.min || data.loss_date > window.max)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Date of loss must fall within the cover period.',
        path: ['loss_date'],
      })
    }
    if (data.date_notify_broker && data.loss_date && data.date_notify_broker < data.loss_date) {
      ctx.addIssue({
        code: 'custom',
        message: 'Broker notification cannot be before the date of loss.',
        path: ['date_notify_broker'],
      })
    }
  })
}

/** True when this file matches BrokerSuite360's register upload rules. */
export function isAllowedBs360Document(file: File): boolean {
  const name = file.name.toLowerCase()
  const allowed = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg']
  return allowed.some((ext) => name.endsWith(ext)) && file.size <= BS360_DOCUMENT_MAX_BYTES
}

/** Default every non-preselected row to Supply later so the clerk can register without files. */
export function initialBs360DocumentChoices(documents: Bs360ChecklistDocument[]): Record<number, Bs360DocumentChoice> {
  const choices: Record<number, Bs360DocumentChoice> = {}
  for (const document of documents) {
    if (!document.preselected) {
      choices[document.id] = 'later'
    }
  }
  return choices
}

/**
 * Local checklist payload for Acensure. BrokerSuite360 still receives empty arrays
 * until documents_enabled is turned on.
 */
export function bs360DocumentSelection(input: {
  documents: Bs360ChecklistDocument[]
  choices: Record<number, Bs360DocumentChoice>
  files: Record<number, File | null>
}): {
  received: number[]
  outstanding: number[]
  documents: Bs360ChecklistDocument[]
  files: Record<number, File>
  issue: 'Yes' | 'No'
} {
  const received: number[] = []
  const outstanding: number[] = []
  const files: Record<number, File> = {}

  for (const document of input.documents) {
    if (document.preselected) continue
    const choice = input.choices[document.id] ?? 'later'
    if (choice === 'attach') {
      const file = input.files[document.id]
      if (file) {
        received.push(document.id)
        files[document.id] = file
      }
    } else {
      outstanding.push(document.id)
    }
  }

  return {
    received,
    outstanding,
    documents: input.documents,
    files,
    issue: received.length > 0 || outstanding.length > 0 ? 'Yes' : 'No',
  }
}

/** JSON body for POST claims/external/brokersuite360/claims. */
export function buildBs360RegisterPayload(input: {
  values: Bs360RegisterValues
  vehicle: Bs360Vehicle
  match?: AcensureCertificateMatch | null
  policyNumber: string
  documents?: ReturnType<typeof bs360DocumentSelection>
}): Record<string, unknown> {
  const type = input.vehicle.claimTypes.find((row) => String(row.id) === input.values.claim_type_id)
  const selection = input.documents
  const payload: Record<string, unknown> = {
    registration_number: input.vehicle.registrationNo,
    policy_number: input.vehicle.policyNumber ?? input.policyNumber,
    risk_item: input.vehicle.riskId,
    claim_type: type?.name ?? '',
    claim_type_id: type?.id,
    claimant: input.values.claimant.trim(),
    reported_by: input.values.reported_by.trim(),
    clientemail: input.values.clientemail.trim(),
    loss_date: input.values.loss_date,
    date_notify_broker: input.values.date_notify_broker,
    loss_desc: input.values.loss_desc.trim(),
    cover_from: input.vehicle.coverFrom,
    cover_to: input.vehicle.coverTo,
    insured_name: input.vehicle.insuredName,
    insurer_name: input.vehicle.underwriter,
    make: input.vehicle.make,
    model: input.vehicle.model,
    claim_documents_issue: selection?.issue ?? 'No',
    received_documents: selection?.received ?? [],
    outstanding_documents: selection?.outstanding ?? [],
    documents: selection?.documents ?? input.vehicle.documents,
  }

  if (input.match?.certificateId) {
    payload.certificate_id = Number(input.match.certificateId)
  }

  if (input.match?.vehicleId) {
    payload.vehicle_id = Number(input.match.vehicleId)
  }

  return payload
}

/**
 * Multipart body when the clerk attached files. Laravel reads files[id].
 * JSON fields are sent as strings; arrays use the [] suffix.
 */
export function buildBs360RegisterFormData(input: {
  values: Bs360RegisterValues
  vehicle: Bs360Vehicle
  match?: AcensureCertificateMatch | null
  policyNumber: string
  documents: ReturnType<typeof bs360DocumentSelection>
}): FormData {
  const payload = buildBs360RegisterPayload(input)
  const form = new FormData()

  for (const [key, value] of Object.entries(payload)) {
    if (value == null) continue
    if (key === 'documents' && Array.isArray(value)) {
      value.forEach((row, index) => {
        if (!row || typeof row !== 'object') return
        const document = row as Bs360ChecklistDocument
        form.append(`documents[${index}][id]`, String(document.id))
        form.append(`documents[${index}][title]`, document.title)
        form.append(`documents[${index}][preselected]`, document.preselected ? '1' : '0')
      })
      continue
    }
    if (Array.isArray(value)) {
      value.forEach((item) => form.append(`${key}[]`, String(item)))
      continue
    }
    form.append(key, String(value))
  }

  for (const [id, file] of Object.entries(input.documents.files)) {
    form.append(`files[${id}]`, file)
  }

  return form
}
