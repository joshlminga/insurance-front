import { describe, expect, it } from 'vitest'
import type { StatusCatalog, StatusReason } from '@/utils/claims'
import { buildStatusFormData, buildStatusSchema, type StatusFormValues } from './claim-status-form'

const reportReason: StatusReason = {
  code: 'assessor_report_received',
  label: "Assessor's report and estimate received",
  sections: [{
    key: 'details',
    label: 'DETAILS',
    fields: [
      { type: 'file', key: 'assessment_report', label: 'Assessment Report', required: true, placeholder: null, currency: null },
      { type: 'date', key: 'date_report_received', label: 'Date Report Received', required: true, placeholder: null, currency: null },
    ],
  }],
}

const settledReason: StatusReason = {
  code: 'claim_fully_settled',
  label: 'Claim fully settled and closed',
  sections: [{
    key: 'details',
    label: 'DETAILS',
    fields: [
      { type: 'number', key: 'amount_settled', label: 'Amount Settled (KES)', required: false, placeholder: null, currency: 'KES' },
    ],
  }],
}

const missingDocsReason: StatusReason = {
  code: 'missing_documents_flagged',
  label: 'Missing document(s) flagged',
  sections: [{
    key: 'details',
    label: 'DETAILS',
    fields: [
      { type: 'automated_list', key: 'missing_documents', label: 'Missing Document(s)', required: true, placeholder: null, currency: null },
    ],
  }],
}

const catalog: StatusCatalog = {
  reasons: {
    assessment_report_received: [reportReason],
    settled: [settledReason],
    document_pending: [missingDocsReason],
    reopened: [],
  },
  description: { label: 'Description', required: true, maxLength: 5000, placeholder: '', helpText: '' },
}

const values = (overrides: Partial<StatusFormValues>): StatusFormValues => ({
  status: '',
  reason_code: '',
  reason: '',
  description: '',
  details: {},
  ...overrides,
})

describe('buildStatusSchema', () => {
  it('needs a reason, description and every required detail field', () => {
    const schema = buildStatusSchema(catalog, 'assessment_report_received', 'assessor_report_received')
    const result = schema.safeParse(values({ status: 'assessment_report_received' }))

    expect(result.success).toBe(false)
    const paths = result.error?.issues.map((issue) => issue.path.join('.'))
    expect(paths).toEqual(expect.arrayContaining([
      'reason_code',
      'description',
      'details.assessment_report',
      'details.date_report_received',
    ]))
  })

  it('accepts a complete update with a file', () => {
    const schema = buildStatusSchema(catalog, 'assessment_report_received', 'assessor_report_received')
    const result = schema.safeParse(values({
      status: 'assessment_report_received',
      reason_code: 'assessor_report_received',
      description: 'Report received',
      details: {
        assessment_report: new File(['x'], 'report.pdf', { type: 'application/pdf' }),
        date_report_received: '2026-10-20',
      },
    }))

    expect(result.success).toBe(true)
  })

  it('leaves optional amounts optional but rejects text in them', () => {
    const schema = buildStatusSchema(catalog, 'settled', 'claim_fully_settled')
    const base = values({ status: 'settled', reason_code: 'claim_fully_settled', description: 'Paid' })

    expect(schema.safeParse(base).success).toBe(true)
    expect(schema.safeParse({ ...base, details: { amount_settled: 'abc' } }).success).toBe(false)
  })

  it('asks nothing extra for the automated missing-documents list', () => {
    const schema = buildStatusSchema(catalog, 'document_pending', 'missing_documents_flagged')
    const result = schema.safeParse(values({ status: 'document_pending', reason_code: 'missing_documents_flagged', description: 'Chase' }))

    expect(result.success).toBe(true)
  })

  it('keeps the free-text reason optional for statuses without catalog reasons', () => {
    const schema = buildStatusSchema(catalog, 'reopened', '')

    expect(schema.safeParse(values({ status: 'reopened' })).success).toBe(true)
  })
})

describe('buildStatusFormData', () => {
  it('sends the reason code, detail values and files as multipart fields', () => {
    const file = new File(['x'], 'report.pdf', { type: 'application/pdf' })
    const formData = buildStatusFormData(values({
      status: 'assessment_report_received',
      reason_code: 'assessor_report_received',
      reason: 'ignored',
      description: '  Report received  ',
      details: { assessment_report: file, date_report_received: '2026-10-20', stale_field: 'from another reason' },
    }), reportReason)

    expect(formData.get('status')).toBe('assessment_report_received')
    expect(formData.get('reason_code')).toBe('assessor_report_received')
    expect(formData.get('reason')).toBeNull()
    expect(formData.get('description')).toBe('Report received')
    expect(formData.get('details[assessment_report]')).toBeInstanceOf(File)
    expect(formData.get('details[date_report_received]')).toBe('2026-10-20')
    expect(formData.get('details[stale_field]')).toBeNull()
    expect(formData.get('confirm_warnings')).toBeNull()
  })

  it('sends the free-text reason when the status has no catalog reasons, and the confirmation flag on retry', () => {
    const formData = buildStatusFormData(values({ status: 'reopened', reason: 'Client appealed' }), null, { confirmWarnings: true })

    expect(formData.get('reason')).toBe('Client appealed')
    expect(formData.get('reason_code')).toBeNull()
    expect(formData.get('confirm_warnings')).toBe('1')
  })
})
