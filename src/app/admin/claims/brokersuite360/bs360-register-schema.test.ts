import { describe, expect, it } from 'vitest'
import type { PolicySearchHit } from '@/utils/claims'
import {
  bs360LossDateBounds,
  bs360DocumentSelection,
  buildBs360RegisterFormData,
  buildBs360RegisterPayload,
  initialBs360DocumentChoices,
  initialBs360RegisterValues,
  makeBs360RegisterSchema,
  matchAcensureCertificate,
  policyHitFromBs360Vehicle,
  shouldLockPrefill,
  type Bs360Vehicle,
} from './bs360-register-schema'

const formValues = {
  claim_type_id: '270',
  claimant: 'NICHOLAS KAMAU',
  reported_by: 'NICHOLAS KAMAU',
  clientemail: 'client@example.com',
  loss_date: '2026-12-10',
  date_notify_broker: '2026-12-11',
  loss_desc: 'Rear bumper damaged.',
}

const vehicle: Bs360Vehicle = {
  riskId: 157,
  registrationNo: 'KAE021E',
  make: '1955 CUSTOM BELAIR',
  model: '1955 Custom Belair',
  insuredName: 'NICHOLAS KAMAU',
  clientEmail: 'client@example.com',
  canRegister: true,
  coverFrom: '2026-10-28',
  coverTo: '2027-10-27',
  underwriter: 'APA Insurance Limited',
  policyNumber: 'POL-0006/2026',
  manufactureYear: 2020,
  sumInsured: 530000,
  className: 'General',
  coverStatus: 'Active',
  claimTypes: [{ id: 270, name: 'Windscreen Claim', turnaroundDays: 7 }],
  documents: [
    { id: 4, title: 'Claims Form', preselected: true },
    { id: 8, title: 'Copy Of Valid Driving License', preselected: false },
    { id: 9, title: 'Copy Of Identification Card', preselected: false },
  ],
}

function hit(overrides: Partial<PolicySearchHit> = {}): PolicySearchHit {
  return {
    certificateId: '44',
    invoiceId: null,
    purchaseId: null,
    registration: 'KAE 021E',
    policyNumber: 'POL-0006/2026',
    certificateNumber: null,
    insuredName: 'NICHOLAS KAMAU',
    insuredEmail: null,
    insurerName: null,
    coverFrom: '2026-10-28',
    coverTo: '2027-10-27',
    status: 'active',
    winnerCertificateId: null,
    vehicleId: '9',
    vehicleYear: null,
    coverType: null,
    vehicleClass: null,
    sumInsured: null,
    premium: null,
    policiesOnRecord: 1,
    claims: { total: 0, open: 0, lastStatus: null, lastStatusLabel: null },
    vehicles: [{
      id: '9',
      label: 'KAE021E',
      registrationNumber: 'KAE021E',
      make: null,
      model: null,
      preselected: true,
      certificateId: '44',
      canRegister: true,
      reason: null,
    }],
    canRegister: true,
    statusLabel: 'Active',
    reason: null,
    ...overrides,
  }
}

describe('matchAcensureCertificate', () => {
  it('matches policy and plate after stripping spaces and hyphens', () => {
    expect(matchAcensureCertificate([hit()], 'POL-0006/2026', 'kae 021e')).toEqual({
      certificateId: '44',
      vehicleId: '9',
    })
  })

  it('skips a cover that cannot take a claim', () => {
    expect(matchAcensureCertificate([hit({ canRegister: false })], 'POL-0006/2026', 'KAE021E')).toBeNull()
  })

  it('rejects a different policy number', () => {
    expect(matchAcensureCertificate([hit({ policyNumber: 'POL-9999/2026' })], 'POL-0006/2026', 'KAE021E')).toBeNull()
  })
})

describe('makeBs360RegisterSchema', () => {
  const schema = makeBs360RegisterSchema({ coverFrom: '2026-10-28', coverTo: '2027-10-27' })
  const valid = {
    claim_type_id: '270',
    claimant: 'NICHOLAS KAMAU',
    reported_by: 'NICHOLAS KAMAU',
    clientemail: 'client@example.com',
    loss_date: '2026-12-10',
    date_notify_broker: '2026-12-11',
    loss_desc: 'Hit from behind at Westlands roundabout.',
  }

  it('accepts a complete claim inside the cover window', () => {
    expect(schema.safeParse(valid).success).toBe(true)
  })

  it('rejects a bad email and a missing claim type', () => {
    expect(schema.safeParse({ ...valid, clientemail: 'n@gmail', claim_type_id: '' }).success).toBe(false)
  })

  it('rejects a loss date outside cover and a notify date before loss', () => {
    expect(schema.safeParse({ ...valid, loss_date: '2026-10-01' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, date_notify_broker: '2026-12-09' }).success).toBe(false)
  })
})

describe('bs360 helpers', () => {
  it('locks a filled name, and only locks a usable email', () => {
    expect(shouldLockPrefill('NICHOLAS KAMAU')).toBe(true)
    expect(shouldLockPrefill('')).toBe(false)
    expect(shouldLockPrefill('client@example.com', 'email')).toBe(true)
    expect(shouldLockPrefill('n@gmail', 'email')).toBe(false)
  })

  it('builds a payload with empty document arrays and issue No', () => {
    const payload = buildBs360RegisterPayload({
      values: {
        claim_type_id: '270',
        claimant: 'NICHOLAS KAMAU',
        reported_by: 'NICHOLAS KAMAU',
        clientemail: 'client@example.com',
        loss_date: '2026-12-10',
        date_notify_broker: '2026-12-11',
        loss_desc: 'Rear bumper damaged.',
      },
      vehicle,
      match: { certificateId: '44', vehicleId: '9' },
      policyNumber: 'POL-0006/2026',
    })
    expect(payload).toMatchObject({
      certificate_id: 44,
      vehicle_id: 9,
      risk_item: 157,
      claim_type: 'Windscreen Claim',
      claim_type_id: 270,
      claim_documents_issue: 'No',
      received_documents: [],
      outstanding_documents: [],
    })
    expect(payload.documents).toEqual(vehicle.documents)
  })

  it('marks outstanding rows when the clerk leaves the checklist for later', () => {
    const choices = initialBs360DocumentChoices(vehicle.documents)
    expect(choices).toEqual({ 8: 'later', 9: 'later' })
    const selection = bs360DocumentSelection({
      documents: vehicle.documents,
      choices,
      files: {},
    })
    expect(selection.received).toEqual([])
    expect(selection.outstanding).toEqual([8, 9])
    expect(selection.issue).toBe('Yes')
    const payload = buildBs360RegisterPayload({
      values: formValues,
      vehicle,
      policyNumber: 'POL-0006/2026',
      documents: selection,
    })
    expect(payload).toMatchObject({
      claim_documents_issue: 'Yes',
      received_documents: [],
      outstanding_documents: [8, 9],
    })
  })

  it('puts attached files into FormData under files[id]', () => {
    const file = new File(['licence'], 'licence.pdf', { type: 'application/pdf' })
    const selection = bs360DocumentSelection({
      documents: vehicle.documents,
      choices: { 8: 'attach', 9: 'later' },
      files: { 8: file },
    })
    expect(selection.received).toEqual([8])
    expect(selection.outstanding).toEqual([9])
    const form = buildBs360RegisterFormData({
      values: formValues,
      vehicle,
      policyNumber: 'POL-0006/2026',
      documents: selection,
    })
    expect(form.get('files[8]')).toBe(file)
    expect(form.getAll('received_documents[]')).toEqual(['8'])
    expect(form.getAll('outstanding_documents[]')).toEqual(['9'])
    expect(form.get('documents[0][preselected]')).toBe('1')
  })

  it('builds a BrokerSuite360-only payload without a local certificate', () => {
    const payload = buildBs360RegisterPayload({
      values: {
        claim_type_id: '270',
        claimant: 'NICHOLAS KAMAU',
        reported_by: 'NICHOLAS KAMAU',
        clientemail: 'client@example.com',
        loss_date: '2026-12-10',
        date_notify_broker: '2026-12-11',
        loss_desc: 'Rear bumper damaged.',
      },
      vehicle,
      policyNumber: 'POL-0006/2026',
    })
    expect(payload.certificate_id).toBeUndefined()
    expect(payload).toMatchObject({
      registration_number: 'KAE021E',
      policy_number: 'POL-0006/2026',
      cover_from: '2026-10-28',
      cover_to: '2027-10-27',
      risk_item: 157,
    })
  })

  it('maps a BrokerSuite360 vehicle onto the dashboard summary card', () => {
    const summary = policyHitFromBs360Vehicle(vehicle, 'POL-0006/2026')
    expect(summary.policyNumber).toBe('POL-0006/2026')
    expect(summary.registration).toBe('KAE021E')
    expect(summary.insuredName).toBe('NICHOLAS KAMAU')
    expect(summary.insurerName).toBe('APA Insurance Limited')
    expect(summary.canRegister).toBe(true)
    expect(summary.sumInsured).toBe(530000)
  })

  it('defaults dates from cover and today', () => {
    expect(bs360LossDateBounds({ coverFrom: '2026-10-28', coverTo: '2027-10-27', today: '2026-12-16' })).toEqual({
      min: '2026-10-28',
      max: '2026-12-16',
    })
    const values = initialBs360RegisterValues(vehicle, 'Acentria Tech')
    expect(values.claimant).toBe('NICHOLAS KAMAU')
    expect(values.reported_by).toBe('NICHOLAS KAMAU')
  })
})
