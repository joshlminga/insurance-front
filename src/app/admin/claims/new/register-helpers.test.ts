import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PolicyDocumentSlot, PolicySnapshot } from '@/utils/claims'
import {
  buildClaimFormData,
  claimTypeIconKey,
  clearDraft,
  countMissingRequired,
  daysBetween,
  documentReadiness,
  draftKey,
  emptyRegisterValues,
  formatDraftTime,
  formatFileSize,
  handlerInitials,
  initialRegisterValues,
  readDraft,
  writeDraft,
} from './register-helpers'

const policy = {
  certificateId: '12',
  selectedVehicleId: '9',
  customerName: 'Acentria Tech',
  customerEmail: 'tech@acentriagroup.com',
  customerPhone: '705200222',
} as PolicySnapshot

const slot = (key: string, found = false): PolicyDocumentSlot => ({
  key,
  label: key,
  mandatory: true,
  found,
  hint: null,
  downloadUrl: null,
  templateUrl: null,
  exampleUrl: null,
  claimTypeIds: [],
  requirementId: null,
})

describe('countMissingRequired', () => {
  it('counts the empty required fields', () => {
    const values = emptyRegisterValues(policy, 5)
    // vehicle, claimant x3 and reported_by are filled. Handler, type, tat and three dates are empty.
    expect(countMissingRequired(values)).toBe(6)
    expect(countMissingRequired({ ...values, handler_id: '3', claim_type_id: '2', tat_days: '21', loss_date: 'a', notified_to_organization_date: 'b', notified_to_insurer_date: 'c' })).toBe(0)
  })

  it('treats spaces as empty', () => {
    expect(countMissingRequired({ claimant_name: '   ' })).toBe(11)
  })
})

describe('small formatters', () => {
  it('makes initials', () => {
    expect(handlerInitials('Josh Minga')).toBe('JM')
    expect(handlerInitials('  cher ')).toBe('C')
    expect(handlerInitials('')).toBe('?')
    expect(handlerInitials(null)).toBe('?')
  })

  it('picks a claim type icon from the name', () => {
    expect(claimTypeIconKey('Flood Damage')).toBe('flood')
    expect(claimTypeIconKey('Theft')).toBe('theft')
    expect(claimTypeIconKey('Windscreen')).toBe('windscreen')
    expect(claimTypeIconKey('Fire Damage')).toBe('fire')
    expect(claimTypeIconKey('Accident Damage')).toBe('accident')
    expect(claimTypeIconKey('Towing & Recovery')).toBe('default')
  })

  it('counts days between two dates', () => {
    expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1)
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(0)
    expect(daysBetween('x', '2026-12-01')).toBeNull()
  })

  it('formats file sizes', () => {
    expect(formatFileSize(840_000)).toBe('840 KB')
    expect(formatFileSize(2_400_000)).toBe('2.4 MB')
    expect(formatFileSize(512)).toBe('512 B')
  })
})

describe('documentReadiness', () => {
  const slots = [
    slot('motor_certificate', true),
    slot('identity_card', true),
    slot('driving_licence'),
    slot('repair_estimate'),
    slot('valuation_report'),
  ]

  it('counts what is attached, uploaded, requested and left for the valuer', () => {
    const files = { driving_licence: new File(['x'], 'dl.pdf') }
    expect(documentReadiness(slots, files, 'have_documents')).toEqual({
      total: 5, attached: 2, uploaded: 1, ready: 3, requested: 1, valuer: 1,
    })
  })

  it('ignores picked files when the clerk says no documents', () => {
    const files = { driving_licence: new File(['x'], 'dl.pdf') }
    expect(documentReadiness(slots, files, 'no_documents')).toMatchObject({ uploaded: 0, ready: 2, requested: 2, valuer: 1 })
  })
})

describe('buildClaimFormData', () => {
  it('sends files only in have_documents mode and strips commas from the amount', () => {
    const values = { ...emptyRegisterValues(policy, 5), claimed_amount: '2,000,000', handler_id: '3' }
    const files = { driving_licence: new File(['x'], 'dl.pdf') }

    const withFiles = buildClaimFormData(values, '12', files)
    expect(withFiles.get('claimed_amount')).toBe('2000000')
    expect(withFiles.get('certificate_id')).toBe('12')
    expect(withFiles.get('files[driving_licence]')).toBeInstanceOf(File)

    const without = buildClaimFormData({ ...values, document_mode: 'no_documents' }, '12', files)
    expect(without.get('files[driving_licence]')).toBeNull()
  })
})

describe('draft storage', () => {
  const key = draftKey({ locationId: '4', certificateId: '12', vehicleId: '9' })

  // The test environment has no real localStorage, so give it a tiny in-memory one.
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => store.get(name) ?? null,
      setItem: (name: string, value: string) => void store.set(name, value),
      removeItem: (name: string) => void store.delete(name),
    })
  })

  it('builds one key per organisation, cover and vehicle', () => {
    expect(key).toBe('claims-draft:4:12:9')
    expect(draftKey({ certificateId: '12' })).toBe('claims-draft:own:12:any')
  })

  it('saves, reads and clears a draft', () => {
    expect(readDraft(key)).toBeNull()

    const values = { ...emptyRegisterValues(policy, 5), note: 'Parked at the client premises' }
    const saved = writeDraft(key, values, new Date('2026-12-02T10:52:00Z'))

    expect(saved?.savedAt).toBe('2026-12-02T10:52:00.000Z')
    expect(readDraft(key)?.values.note).toBe('Parked at the client premises')

    clearDraft(key)
    expect(readDraft(key)).toBeNull()
  })

  it('puts a saved draft on top of the policy defaults', () => {
    writeDraft(key, { ...emptyRegisterValues(policy, 5), note: 'Saved note' })
    const values = initialRegisterValues(policy, 5, key)
    expect(values.note).toBe('Saved note')
    expect(values.claimant_name).toBe('Acentria Tech')
  })

  it('ignores a broken draft', () => {
    localStorage.setItem(key, '{not json')
    expect(readDraft(key)).toBeNull()
    localStorage.setItem(key, JSON.stringify({ values: 'x' }))
    expect(readDraft(key)).toBeNull()
  })

  it('formats the saved time as HH:mm', () => {
    expect(formatDraftTime('nonsense')).toBe('')
    expect(formatDraftTime(new Date(2026, 11, 2, 9, 5).toISOString())).toBe('09:05')
  })
})
