import { describe, expect, it } from 'vitest'
import {
  insurerInitials,
  normalizeSettingsInsurers,
  normalizeTemplates,
  nextStatusLabel,
  normalizeStatusCatalog,
  readStatusDetails,
  buildCoverTimeline,
  coverProgress,
  coverStateNote,
  coverStateOf,
  formatDayMonthYear,
  summarizeSearchHits,
  detectSearchTerm,
  formatCompactAmount,
  formatKes,
  normalizeClaimsDashboard,
  normalizeClaimsListSummary,
  normalizeDashboardClaimRow,
  CLAIM_NOTE_WORD_LIMIT,
  confirmationMessage,
  countWords,
  displayTatBadge,
  earliestClaimNotificationDate,
  formatClaimDisplayDate,
  coverClaimBlockedMessage,
  lossDateBounds,
  normalizeClaimDetail,
  normalizeClaimRow,
  normalizePolicy,
  normalizePolicyHit,
  normalizeRegistration,
  normalizeRequirements,
  readCreatedClaim,
  readEmailPreview,
  claimProgress,
  brokersuiteClaimProgress,
  formatReviewWait,
  normalizePolicyClaims,
  documentsProgress,
  emailLogCounts,
  formatClaimDateTime,
  formatClaimStamp,
  formatClaimTime,
  nairobiDateTime,
  normalizeRegisteredClaim,
  splitClaimNumber,
  readGateBanners,
  resolveTatBadge,
  todayInNairobi,
  yesterdayInNairobi,
} from '@/utils/claims'

describe('normalizeRegistration', () => {
  it('uppercases and removes spaces and dashes', () => {
    expect(normalizeRegistration(' kdd 123-a ')).toBe('KDD123A')
  })
})

describe('formatClaimDisplayDate', () => {
  it('formats ISO dates as DD/Month Name/YYYY', () => {
    expect(formatClaimDisplayDate('2026-10-13')).toBe('13/October/2026')
    expect(formatClaimDisplayDate('2026-01-03T00:00:00Z')).toBe('03/January/2026')
    expect(formatClaimDisplayDate(null)).toBe('—')
  })
})

describe('countWords', () => {
  it('counts words and ignores extra spaces', () => {
    expect(countWords('  one   two three ')).toBe(3)
    expect(countWords('')).toBe(0)
  })

  it(`treats ${CLAIM_NOTE_WORD_LIMIT} words as the note limit`, () => {
    const note = Array.from({ length: CLAIM_NOTE_WORD_LIMIT }, () => 'word').join(' ')
    expect(countWords(note)).toBe(CLAIM_NOTE_WORD_LIMIT)
    expect(countWords(`${note} extra`)).toBe(CLAIM_NOTE_WORD_LIMIT + 1)
  })
})

describe('resolveTatBadge', () => {
  it('is overdue when the due date is before today', () => {
    expect(resolveTatBadge({ dueDate: '2026-10-01', today: '2026-10-03' })).toBe('overdue')
  })

  it('is due soon on the due date and inside the warning window', () => {
    expect(resolveTatBadge({ dueDate: '2026-10-03', today: '2026-10-03' })).toBe('due_soon')
    expect(resolveTatBadge({ dueDate: '2026-10-05', today: '2026-10-03', warningDays: 2 })).toBe('due_soon')
  })

  it('is on track when the due date is further out', () => {
    expect(resolveTatBadge({ dueDate: '2026-10-20', today: '2026-10-03' })).toBe('on_track')
  })

  it('hides the badge for closed or held claims', () => {
    expect(resolveTatBadge({ dueDate: '2026-10-01', today: '2026-10-03', closed: true })).toBeNull()
    expect(resolveTatBadge({ dueDate: '2026-10-01', today: '2026-10-03', onHold: true })).toBeNull()
  })
})

describe('displayTatBadge', () => {
  it('keeps the nested API tat.badge including closed', () => {
    expect(displayTatBadge({ tatBadge: 'closed' })).toBe('closed')
    expect(displayTatBadge({ tatBadge: 'on_track' })).toBe('on_track')
  })
})

describe('todayInNairobi', () => {
  it('uses the Nairobi calendar date', () => {
    expect(todayInNairobi(new Date('2026-10-02T22:00:00Z'))).toBe('2026-10-03')
  })
})

describe('yesterdayInNairobi', () => {
  it('is one calendar day before today in Nairobi', () => {
    expect(yesterdayInNairobi(new Date('2026-10-02T22:00:00Z'))).toBe('2026-10-02')
  })
})

describe('lossDateBounds', () => {
  it('intersects yesterday–today with the cover period', () => {
    expect(
      lossDateBounds({
        issuedDate: '2026-01-01',
        expiryDate: '2026-12-31',
        today: '2026-10-03',
      }),
    ).toEqual({ min: '2026-10-02', max: '2026-10-03' })
  })

  it('tightens when cover starts inside the lookback window', () => {
    expect(
      lossDateBounds({
        issuedDate: '2026-10-03',
        expiryDate: '2026-12-31',
        today: '2026-10-03',
      }),
    ).toEqual({ min: '2026-10-03', max: '2026-10-03' })
  })

  it('returns null when cover does not overlap yesterday or today', () => {
    expect(
      lossDateBounds({
        issuedDate: '2026-01-01',
        expiryDate: '2026-10-01',
        today: '2026-10-03',
      }),
    ).toBeNull()

    expect(
      lossDateBounds({
        issuedDate: '2026-10-04',
        expiryDate: '2026-12-31',
        today: '2026-10-03',
      }),
    ).toBeNull()
  })
})

describe('coverClaimBlockedMessage', () => {
  it('names the future cover start date', () => {
    expect(
      coverClaimBlockedMessage({
        issuedDate: '2027-04-20',
        expiryDate: '2028-04-19',
        today: '2026-10-03',
      }),
    ).toBe('Cover is not active until 20/April/2027, claim cannot be registered')
  })

  it('falls back when the cover has already ended', () => {
    expect(
      coverClaimBlockedMessage({
        issuedDate: '2026-01-01',
        expiryDate: '2026-10-01',
        today: '2026-10-03',
      }),
    ).toBe('This cover is not in force for yesterday or today, so a claim cannot be registered')
  })
})

describe('readGateBanners', () => {
  it('maps premium / risk_note / debit_note from the API gate shape', () => {
    const banners = readGateBanners({
      premium: {
        status: 'partial',
        label: '1 of 2 instalments paid',
        warning: '1 of 2 instalments paid',
        reason: null,
      },
      risk_note: {
        passed: true,
        status: 'active',
        label: 'Active',
        reason: null,
      },
      debit_note: {
        passed: true,
        status: 'approved',
        label: 'Approved',
        reason: null,
      },
    })

    expect(banners.find((banner) => banner.key === 'premium')?.status).toBe('warning')
    expect(banners.find((banner) => banner.key === 'premium')?.message).toMatch(/instalments/i)
    expect(banners.find((banner) => banner.key === 'risk_note')?.status).toBe('pass')
    expect(banners.find((banner) => banner.key === 'debit')?.status).toBe('pass')
  })

  it('keeps debit about the issued cover and drops finance sync text', () => {
    const banners = readGateBanners({
      premium: { status: 'paid', label: 'Paid', warning: null, reason: null },
      risk_note: { passed: false, status: 'expired', label: 'Expired', reason: 'Cover is expired' },
      debit_note: { passed: true, status: 'approved', label: 'sync_status is false', reason: null },
    })

    expect(banners.find((banner) => banner.key === 'debit')?.message).toMatch(/issued/i)
    expect(banners.find((banner) => banner.key === 'debit')?.message).not.toMatch(/sync/i)
    expect(banners.find((banner) => banner.key === 'risk_note')?.status).toBe('fail')
  })
})

describe('normalizePolicyHit', () => {
  it('reads insured_name, cover_to, and vehicles[]', () => {
    const hit = normalizePolicyHit({
      certificate_id: 12,
      policy_number: 'POL-1',
      certificate_number: 'CERT-1',
      insured_name: 'Jane Doe',
      insurer_name: 'Acme',
      cover_to: '2027-01-01',
      vehicles: [
        {
          vehicle_id: 9,
          registration_number: 'KDD123A',
          make: 'Toyota',
          model: 'Axio',
          preselected: true,
        },
      ],
    })

    expect(hit?.insuredName).toBe('Jane Doe')
    expect(hit?.coverTo).toBe('2027-01-01')
    expect(hit?.registration).toBe('KDD123A')
    expect(hit?.vehicles[0]?.id).toBe('9')
  })

  it('reads can_register, status_label, and reason for the card and each vehicle', () => {
    const hit = normalizePolicyHit({
      certificate_id: 30,
      can_register: false,
      status_label: 'Overlaps',
      reason: 'Not selectable: overlaps cover ending 30/December/2026',
      vehicles: [
        {
          vehicle_id: 9,
          certificate_id: 30,
          registration_number: 'KBZ555Q',
          can_register: false,
          reason: 'Not selectable: overlaps cover ending 30/December/2026',
        },
      ],
    })

    expect(hit?.canRegister).toBe(false)
    expect(hit?.statusLabel).toBe('Overlaps')
    expect(hit?.reason).toBe('Not selectable: overlaps cover ending 30/December/2026')
    expect(hit?.vehicles[0]?.canRegister).toBe(false)
    expect(hit?.vehicles[0]?.reason).toBe('Not selectable: overlaps cover ending 30/December/2026')
  })

  it('treats a missing can_register as not claimable', () => {
    const hit = normalizePolicyHit({ certificate_id: 31, vehicles: [] })

    expect(hit?.canRegister).toBe(false)
    expect(hit?.statusLabel).toBeNull()
  })

  it('reads the enriched search fields and defaults them when missing', () => {
    const hit = normalizePolicyHit({
      certificate_id: 40,
      invoice_id: 7,
      insured_email: 'jane@example.com',
      cover_from: '2026-01-01',
      cover_to: '2026-12-30',
      status: 'active',
      vehicle_id: 9,
      vehicle_year: 2021,
      cover_type: 'Comprehensive',
      sum_insured: 1500000,
      premium: { status: 'paid', label: 'All', paid_count: 1, total_count: 1, paid_amount: '900000.00', total_amount: '900000.00', currency: 'KES' },
      policies_on_record: 4,
      claims: { total: 2, open: 1, last_status: 'settled', last_status_label: 'Settled / Paid' },
      can_register: true,
    })

    expect(hit?.invoiceId).toBe('7')
    expect(hit?.insuredEmail).toBe('jane@example.com')
    expect(hit?.coverFrom).toBe('2026-01-01')
    expect(hit?.vehicleYear).toBe(2021)
    expect(hit?.sumInsured).toBe(1500000)
    expect(hit?.premium).toMatchObject({ status: 'paid', paidAmount: 900000, currency: 'KES' })
    expect(hit?.policiesOnRecord).toBe(4)
    expect(hit?.claims).toEqual({ total: 2, open: 1, lastStatus: 'settled', lastStatusLabel: 'Settled / Paid' })

    const bare = normalizePolicyHit({ certificate_id: 41 })
    expect(bare?.sumInsured).toBeNull()
    expect(bare?.premium).toBeNull()
    expect(bare?.policiesOnRecord).toBe(1)
    expect(bare?.claims.total).toBe(0)
  })
})

describe('cover progress and states', () => {
  it('counts the day of the cover and the days left', () => {
    expect(coverProgress('2026-01-01', '2026-12-30', '2026-12-02')).toEqual({
      totalDays: 364,
      currentDay: 336,
      daysLeft: 28,
      percent: 92,
    })
  })

  it('clamps before the cover starts and after it ends, and rejects bad dates', () => {
    expect(coverProgress('2026-12-31', '2027-12-30', '2026-12-02')?.currentDay).toBe(1)
    expect(coverProgress('2025-12-01', '2026-11-30', '2026-12-02')).toMatchObject({ currentDay: 365, daysLeft: -2, percent: 100 })
    expect(coverProgress(null, '2026-12-30', '2026-12-02')).toBeNull()
    expect(coverProgress('2026-12-30', '2026-01-01', '2026-12-02')).toBeNull()
  })

  it('maps API statuses to card states and notes', () => {
    const base = normalizePolicyHit({ certificate_id: 1, cover_from: '2026-12-31', cover_to: '2027-12-30', reason: 'Not selectable: overlaps cover ending 30/December/2026' })!

    expect(coverStateOf({ canRegister: true, status: 'active' })).toBe('active')
    expect(coverStateOf({ canRegister: false, status: 'pending' })).toBe('upcoming')
    expect(coverStateOf({ canRegister: false, status: 'overlaps' })).toBe('overlaps')
    expect(coverStateOf({ canRegister: false, status: 'expired' })).toBe('expired')
    expect(coverStateOf({ canRegister: false, status: null })).toBe('expired')

    expect(coverStateNote({ ...base, status: 'pending' })).toBe('Cover starts 31 Dec 2026')
    expect(coverStateNote({ ...base, status: 'expired', coverTo: '2026-11-30' })).toBe('Cover ended 30 Nov 2026')
    expect(coverStateNote({ ...base, status: 'overlaps' })).toBe('Not selectable: overlaps cover ending 30/December/2026')
  })

  it('formats day month year', () => {
    expect(formatDayMonthYear('2026-12-02')).toBe('02 Dec 2026')
    expect(formatDayMonthYear(null)).toBe('—')
  })
})

describe('summarizeSearchHits', () => {
  it('counts active covers and counts open claims once per vehicle', () => {
    const hits = [
      normalizePolicyHit({ certificate_id: 1, vehicle_id: 9, can_register: true, claims: { open: 1 } })!,
      normalizePolicyHit({ certificate_id: 2, vehicle_id: 9, claims: { open: 1 } })!,
      normalizePolicyHit({ certificate_id: 3, vehicle_id: 10, claims: { open: 2 } })!,
    ]

    expect(summarizeSearchHits(hits)).toEqual({ found: 3, activeToday: 1, openClaims: 3 })
  })
})

describe('buildCoverTimeline', () => {
  it('lays covers out on a month axis with a today marker', () => {
    const hits = [
      normalizePolicyHit({ certificate_id: 1, policy_number: 'A', cover_from: '2026-01-01', cover_to: '2026-12-30', can_register: true })!,
      normalizePolicyHit({ certificate_id: 2, policy_number: 'B', cover_from: '2026-12-31', cover_to: '2027-12-30', status: 'pending' })!,
    ]

    const timeline = buildCoverTimeline(hits, '2026-12-02')!

    expect(timeline.months[0]).toEqual({ label: 'Jan', leftPercent: 0 })
    expect(timeline.months).toHaveLength(24)
    expect(timeline.bars[0]).toMatchObject({ certificateId: '1', state: 'active', leftPercent: 0 })
    expect(timeline.bars[1].state).toBe('upcoming')
    expect(timeline.bars[1].leftPercent).toBeGreaterThan(timeline.bars[0].leftPercent)
    expect(timeline.todayPercent).toBeGreaterThan(0)
    expect(timeline.todayPercent).toBeLessThan(timeline.bars[1].leftPercent)
  })

  it('returns null when no cover has dates', () => {
    expect(buildCoverTimeline([normalizePolicyHit({ certificate_id: 1 })!], '2026-12-02')).toBeNull()
  })
})

describe('normalizePolicy', () => {
  it('reads data.gate, data.policy, data.vehicles, and data.documents', () => {
    const policy = normalizePolicy({
      data: {
        certificate_id: 12,
        gate: {
          premium: { status: 'unpaid', label: 'Nothing paid', reason: 'Nothing has been paid' },
          risk_note: { passed: true, status: 'active', label: 'Active', reason: null },
          debit_note: { passed: true, status: 'approved', label: 'Approved', reason: null },
        },
        policy: {
          certificate_id: 12,
          policy_number: 'POL-1',
          certificate_number: 'CERT-1',
          insured_name: 'Jane Doe',
          insured_email: 'jane@example.com',
          insured_phone: '0712345678',
          organization_name: 'LOLC',
          insurer_name: 'Acme',
          insurer_email: 'claims@acme.test',
          cover_from: '2026-01-01',
          cover_to: '2027-01-01',
          registration_number: 'KDD123A',
        },
        vehicles: [
          { vehicle_id: 9, registration_number: 'KDD123A', make: 'Toyota', model: 'Axio', preselected: true },
        ],
        selected_vehicle_id: 9,
        documents: [
          {
            key: 'identity_card',
            label: 'National ID',
            is_mandatory: true,
            state: 'pending',
            missing_message: 'Not found on policy — please upload',
          },
          {
            key: 'requirement_3',
            label: 'Claim form',
            is_mandatory: true,
            state: 'pending',
            download_url: 'https://files.test/cover-id.pdf',
            template_url: 'https://files.test/blank-form.pdf',
            example_url: 'https://files.test/sample-form.pdf',
          },
        ],
      },
    })

    expect(policy?.customerName).toBe('Jane Doe')
    expect(policy?.customerEmail).toBe('jane@example.com')
    expect(policy?.organizationName).toBe('LOLC')
    expect(policy?.insurerName).toBe('Acme')
    expect(policy?.expiryDate).toBe('2027-01-01')
    expect(policy?.selectedVehicleId).toBe('9')
    expect(policy?.banners.find((banner) => banner.key === 'premium')?.status).toBe('fail')
    expect(policy?.documents[0]?.key).toBe('identity_card')
    expect(policy?.documents[0]?.found).toBe(false)
    expect(policy?.documents[1]?.downloadUrl).toBe('https://files.test/cover-id.pdf')
    expect(policy?.documents[1]?.templateUrl).toBe('https://files.test/blank-form.pdf')
    expect(policy?.documents[1]?.exampleUrl).toBe('https://files.test/sample-form.pdf')
  })
})

describe('normalizeSettingsInsurers', () => {
  it('reads insurer rows and totals', () => {
    const result = normalizeSettingsInsurers({
      data: {
        insurers: [
          { id: 3, name: 'CIC General', country: 'Kenya', claims_email: null, claims_cc: [], requirements_count: 5, open_claims_count: 3 },
          {
            id: 4,
            name: 'APA Insurance',
            claims_email: 'claims@apa.test',
            claims_cc: ['underwriting@apa.test', 'claims.cc@apa.test'],
            requirements_count: 7,
            open_claims_count: 0,
          },
        ],
        totals: { insurers: 2, emails_set: 1 },
      },
    })

    expect(result.totals).toEqual({ insurers: 2, emailsSet: 1 })
    expect(result.insurers[0]).toEqual({
      id: '3',
      name: 'CIC General',
      country: 'Kenya',
      claimsEmail: '',
      claimsCc: [],
      requirementsCount: 5,
      openClaimsCount: 3,
    })
    expect(result.insurers[1].claimsEmail).toBe('claims@apa.test')
    expect(result.insurers[1].claimsCc).toEqual(['underwriting@apa.test', 'claims.cc@apa.test'])
  })

  it('reads comma-separated claims_cc strings', () => {
    const result = normalizeSettingsInsurers({
      data: {
        insurers: [{ id: 1, name: 'GA', claims_email: 'a@b.test', claims_cc: ' one@b.test , two@b.test ' }],
      },
    })

    expect(result.insurers[0].claimsCc).toEqual(['one@b.test', 'two@b.test'])
  })

  it('falls back to counting rows when totals are missing', () => {
    const result = normalizeSettingsInsurers({ data: { insurers: [{ id: 1, name: 'GA', claims_email: 'a@b.test' }] } })

    expect(result.totals).toEqual({ insurers: 1, emailsSet: 1 })
  })

  it('returns an empty list for an empty body', () => {
    expect(normalizeSettingsInsurers(null)).toEqual({ insurers: [], totals: { insurers: 0, emailsSet: 0 } })
  })
})

describe('insurerInitials', () => {
  it.each([
    ['CIC General', 'CIC'],
    ['APA Insurance', 'APA'],
    ['Jubilee Allianz', 'JA'],
    ['Madison General', 'MG'],
    ['Britam', 'BRI'],
    ['', '?'],
  ])('%s -> %s', (name, expected) => {
    expect(insurerInitials(name)).toBe(expected)
  })
})

describe('normalizeTemplates', () => {
  it('reads the override flag', () => {
    const rows = normalizeTemplates({
      data: [
        { type: 'acknowledgement', subject: 'S', body: 'B', is_override: true },
        { type: 'status_update', subject: 'S', body: 'B', is_override: false },
      ],
    })

    expect(rows.map((row) => row.isOverride)).toEqual([true, false])
  })
})

describe('normalizeRequirements', () => {
  it('keeps insurer id and template/sample URLs', () => {
    const rows = normalizeRequirements({
      data: [
        {
          id: 7,
          label: 'Claim form',
          description: 'Fill and upload',
          is_mandatory: true,
          allows_multiple: false,
          applicable_claim_type_ids: [1],
          insurer_organization_id: 44,
          template_url: 'https://files.test/template.pdf',
          example_url: 'https://files.test/example.pdf',
        },
      ],
    })

    expect(rows).toEqual([
      {
        id: '7',
        label: 'Claim form',
        description: 'Fill and upload',
        mandatory: true,
        allowsMultiple: false,
        claimTypeIds: ['1'],
        insurerOrganizationId: '44',
        templateUrl: 'https://files.test/template.pdf',
        exampleUrl: 'https://files.test/example.pdf',
      },
    ])
  })
})

describe('normalizeClaimDetail documents', () => {
  it('keeps template and sample URLs separate from the uploaded file download', () => {
    const detail = normalizeClaimDetail({
      data: {
        uuid: 'claim-1',
        claim_number: 'CLM-1',
        status: 'document_pending',
        status_label: 'Document Pending',
        documents: [
          {
            id: 9,
            label: 'Claim form',
            state: 'pending',
            is_mandatory: true,
            template_url: 'https://files.test/template.pdf',
            example_url: 'https://files.test/example.pdf',
            files: [
              {
                is_current: true,
                download_url: 'https://files.test/uploaded.pdf',
                original_name: 'uploaded.pdf',
              },
            ],
          },
        ],
      },
    })

    expect(detail?.documents[0]).toMatchObject({
      downloadUrl: 'https://files.test/uploaded.pdf',
      templateUrl: 'https://files.test/template.pdf',
      exampleUrl: 'https://files.test/example.pdf',
      fileName: 'uploaded.pdf',
    })
  })

  it('reads the certificate invoice id from the linked reference', () => {
    const detail = normalizeClaimDetail({
      data: {
        uuid: 'claim-1',
        claim_number: 'CLM-1',
        status: 'registered',
        status_label: 'Registered',
        documents: [
          {
            id: 1,
            label: 'Copy of Insurance Policy',
            state: 'linked',
            slot_key: 'motor_certificate',
            linked_reference: { type: 'motor_certificate', id: 5, invoice_id: 88 },
          },
          { id: 2, label: 'Claim form', state: 'pending' },
        ],
      },
    })

    expect(detail?.documents[0]?.certificateInvoiceId).toBe('88')
    expect(detail?.documents[1]?.certificateInvoiceId).toBeNull()
  })
})

describe('earliestClaimNotificationDate', () => {
  it('is at least 1 day after loss, and never before today', () => {
    expect(earliestClaimNotificationDate('2026-10-01', '2026-10-03')).toBe('2026-10-03')
    expect(earliestClaimNotificationDate('2026-10-02', '2026-10-03')).toBe('2026-10-03')
    expect(earliestClaimNotificationDate('2026-10-03', '2026-10-03')).toBe('2026-10-04')
  })
})

describe('normalizeClaimRow', () => {
  it('reads registration_number and nested tat.badge', () => {
    const row = normalizeClaimRow({
      uuid: 'abc',
      claim_number: 'CLM-1',
      registration_number: 'KDD123A',
      policy_number: 'POL-1',
      status: 'claim_notified',
      status_label: 'Claim Notified / Logged',
      tat: { due_date: '2026-10-20', days_remaining: 17, badge: 'on_track' },
    })

    expect(row?.registration_number).toBe('KDD123A')
    expect(row?.tat_badge).toBe('on_track')
    expect(row?.tat_due_date).toBe('2026-10-20')
  })
})

describe('readCreatedClaim', () => {
  it('reads data.claim_number and data.claim.uuid', () => {
    expect(readCreatedClaim({
      data: {
        claim_number: 'CLM-99',
        claim: { uuid: 'claim-uuid', claim_number: 'CLM-99' },
      },
    })).toEqual({ claimNumber: 'CLM-99', uuid: 'claim-uuid' })
  })
})

describe('normalizeRegisteredClaim', () => {
  const fullBody = {
    data: {
      claim_number: 'CL-ACENTRIA-MTR-12/2026/00002',
      claim: {
        uuid: 'claim-uuid',
        status: 'document_pending',
        status_label: 'Document pending',
        tat: { due_date: '2026-12-24' },
        claimed_amount: '2000000.00',
        currency: 'KES',
        loss_date: '2026-11-30',
        notified_to_organization_date: '2026-12-01',
        notified_to_insurer_date: '2026-12-02',
        document_mode: 'no_documents',
        claimant: { name: 'Acentria Tech', email: 'tech@acentriagroup.com' },
        handler: { id: 1, name: 'Josh Minga' },
        reported_by: { id: 1, name: 'Josh Minga' },
        claim_type: { id: 3, name: 'Flood' },
        policy: { policy_number: 'Q-MTR-2026-000010' },
        insurer_name: 'APA Insurance Limited',
        insurer_email: 'claims@apa.example',
        vehicle: { registration_number: 'KDP 936S', make: 'Mazda', model: 'Demio' },
        documents: [
          { label: 'Motor certificate', state: 'linked' },
          { label: 'Driving licence', state: 'pending' },
          { label: 'Repair estimate', state: 'requested' },
          { label: 'Logbook', state: 'received' },
        ],
        emails: [
          { template: 'status_update', to: ['x@y.com'], status: 'queued' },
          {
            template: 'acknowledgement',
            to: ['tech@acentriagroup.com'],
            subject: 'Claim acknowledgement & checklist',
            status: 'queued',
            created_at: '2026-12-02T18:14:00+00:00',
          },
        ],
        created_at: '2026-12-02T18:14:00+00:00',
      },
    },
  }

  it('reads the claim, vehicle, documents and acknowledgement email', () => {
    const claim = normalizeRegisteredClaim(fullBody)
    expect(claim).toMatchObject({
      claimNumber: 'CL-ACENTRIA-MTR-12/2026/00002',
      uuid: 'claim-uuid',
      dueDate: '2026-12-24',
      claimedAmount: 2000000,
      handlerName: 'Josh Minga',
      claimTypeName: 'Flood',
      policyNumber: 'Q-MTR-2026-000010',
      insurerEmail: 'claims@apa.example',
      vehicleLabel: 'Mazda Demio',
      documents: { received: 2, total: 4 },
      pendingDocuments: ['Driving licence', 'Repair estimate'],
      registeredBy: 'Josh Minga',
    })
    expect(claim.acknowledgement).toEqual({
      to: 'tech@acentriagroup.com',
      subject: 'Claim acknowledgement & checklist',
      sentAt: '2026-12-02T18:14:00+00:00',
      status: 'queued',
    })
  })

  it('copes with a response that has only the claim number', () => {
    const claim = normalizeRegisteredClaim({ data: { claim_number: 'CLM-1' } })
    expect(claim).toMatchObject({
      claimNumber: 'CLM-1',
      uuid: null,
      handlerName: null,
      insurerEmail: null,
      acknowledgement: null,
      documents: { received: 0, total: 0 },
      pendingDocuments: [],
    })
  })

  it('keeps the BrokerSuite360 claim number when the API sends it', () => {
    const claim = normalizeRegisteredClaim({
      data: {
        claim_number: 'CL-1',
        claim: {
          uuid: 'claim-uuid',
          handled_by: 'brokersuite360',
          external_claim_number: 'BRK/CLM/2026/0013',
        },
      },
    })
    expect(claim.handledBy).toBe('brokersuite360')
    expect(claim.externalClaimNumber).toBe('BRK/CLM/2026/0013')
    expect(claim.documentsDeferred).toBe(false)
  })

  it('reads documents_deferred from the BrokerSuite360 register response', () => {
    const claim = normalizeRegisteredClaim({
      data: {
        documents_deferred: true,
        claim: { uuid: 'claim-uuid', claim_number: 'CL-1', handled_by: 'brokersuite360' },
      },
    })
    expect(claim.documentsDeferred).toBe(true)
  })

  it('falls back to "Claim saved" without a claim number', () => {
    expect(normalizeRegisteredClaim({ data: {} }).claimNumber).toBe('Claim saved')
    expect(normalizeRegisteredClaim(null).claimNumber).toBe('Claim saved')
  })
})

describe('normalizeClaimDetail extras', () => {
  const detail = normalizeClaimDetail({
    data: {
      uuid: 'claim-1',
      claim_number: 'CLM-1',
      status: 'document_pending',
      currency: 'KES',
      tat: { due_date: '2026-12-24', days_remaining: 23, badge: 'on_track' },
      policy: { cover_type: 'Comprehensive' },
      created_at: '2026-12-01T13:30:00+00:00',
      gate: {
        premium: { status: 'partial', paid_count: 1, total_count: 2, paid_amount: '59000.00', total_amount: '100000.00' },
        risk_note: { status: 'active', label: 'Active' },
        debit_note: { status: 'approved', label: 'Approved' },
      },
      emails: [
        {
          id: 4,
          template: 'acknowledgement',
          to: ['tech@acentriagroup.com'],
          cc: [],
          subject: 'Claim received',
          body: '<p>Hi</p>',
          status: 'sent',
          sender: { id: 1, name: 'Josh Minga' },
          created_at: '2026-12-01T13:30:00+00:00',
        },
        { id: 5, template: 'custom', to: ['a@b.com', 'c@d.com'], status: 'queued', sender: { id: 1, name: 'Josh Minga' } },
        { id: 6, template: 'custom', to: ['a@b.com'], status: 'failed', sender: null },
      ],
    },
  })

  it('reads cover type, TAT days, premium instalments and gate labels', () => {
    expect(detail).toMatchObject({
      coverType: 'Comprehensive',
      tatDaysRemaining: 23,
      riskNoteLabel: 'Active',
      debitNoteLabel: 'Approved',
      registeredAt: '2026-12-01T13:30:00+00:00',
      premium: { paidCount: 1, totalCount: 2, paidAmount: 59000, totalAmount: 100000, percent: 59 },
    })
  })

  it('reads the email log with recipients, sender and manual or auto', () => {
    expect(detail?.emails[0]).toMatchObject({
      to: ['tech@acentriagroup.com'],
      body: '<p>Hi</p>',
      senderName: 'Josh Minga',
      isAuto: true,
    })
    expect(detail?.emails[1]).toMatchObject({ recipients: 'a@b.com, c@d.com', isAuto: false })
    expect(detail?.emails[2].isAuto).toBe(true)
  })

  it('gives null premium when the gate has no counts', () => {
    const bare = normalizeClaimDetail({ data: { uuid: 'x', claim_number: 'CLM-2', status: 'claim_notified' } })
    expect(bare?.premium).toBeNull()
    expect(bare?.coverType).toBeNull()
  })

  it('reads BrokerSuite360 local documents from claim detail', () => {
    const detail = normalizeClaimDetail({
      data: {
        uuid: 'claim-bs',
        claim_number: 'CLM-BS',
        status: 'claim_notified',
        handled_by: 'brokersuite360',
        external_documents: {
          deferred: true,
          received: [8],
          outstanding: [9],
          items: [
            { id: 4, title: 'Claims Form', preselected: true, state: 'on_file' },
            {
              id: 8,
              title: 'Copy Of Valid Driving License',
              preselected: false,
              state: 'attached',
              original_name: 'licence.pdf',
              download_url: 'https://files.test/licence.pdf',
            },
            { id: 9, title: 'Copy Of Identification Card', preselected: false, state: 'outstanding' },
          ],
          outstanding_documents: [{ id: 9, title: 'Copy Of Identification Card' }],
          upstream_pending: true,
        },
      },
    })
    expect(detail?.externalDocuments).toMatchObject({
      deferred: true,
      received: [8],
      outstanding: [9],
      upstreamPending: true,
    })
    expect(detail?.externalDocuments?.items[1]).toMatchObject({
      id: 8,
      state: 'attached',
      originalName: 'licence.pdf',
      downloadUrl: 'https://files.test/licence.pdf',
    })
  })

  it('reads BrokerSuite360 status fields from claim detail', () => {
    const detail = normalizeClaimDetail({
      data: {
        uuid: 'claim-bs',
        claim_number: 'CLM-BS',
        status: 'claim_notified',
        handled_by: 'brokersuite360',
        external_status_label: 'Pending Acknowledgement',
        external_status: {
          acknowledgement_status: 'pending',
          label: 'Pending Acknowledgement',
          date: '2026-12-11T08:03:14+03:00',
          waiting_on: { code: 'broker', label: 'Broker' },
          review_seconds: 307,
          review_complete: false,
          rejection_reason: null,
          expected_turnaround_days: null,
          history: [
            { event: 'received', label: 'Claim received', date: '2026-12-11T08:03:14+03:00' },
          ],
        },
      },
    })

    expect(detail?.status).toBe('claim_notified')
    expect(detail?.status_label).toBe('Pending Acknowledgement')
    expect(detail?.externalStatus).toMatchObject({
      acknowledgementStatus: 'pending',
      label: 'Pending Acknowledgement',
      reviewSeconds: 307,
      reviewComplete: false,
    })
    expect(detail?.externalStatus?.waitingOn?.label).toBe('Broker')
    expect(detail?.externalStatus?.history[0]).toMatchObject({
      event: 'received',
      label: 'Claim received',
    })
  })
})

describe('claimProgress', () => {
  const history = (rows: [string, string][]) => rows.map(([toStatus, at], index) => ({
    id: String(index),
    fromStatus: null,
    toStatus,
    reason: null,
    reasonCode: null,
    description: null,
    details: [],
    at,
    userName: null,
  }))
  const states = (status: string) => claimProgress(status, []).map((step) => step.state)

  it('ticks step 1 and waits on step 2 for a notified claim', () => {
    expect(states('claim_notified')).toEqual(['done', 'current', 'upcoming', 'upcoming'])
    expect(states('document_pending')).toEqual(['done', 'current', 'upcoming', 'upcoming'])
  })

  it('keeps step 1 current while the claim is on registration hold', () => {
    expect(states('registration_hold')).toEqual(['current', 'upcoming', 'upcoming', 'upcoming'])
  })

  it('moves along with submitted, approved and settled', () => {
    expect(states('submitted_to_insurer')).toEqual(['done', 'done', 'current', 'upcoming'])
    expect(states('approved')).toEqual(['done', 'done', 'done', 'current'])
    expect(states('settled')).toEqual(['done', 'done', 'done', 'done'])
  })

  it('stops at Declined and names the step', () => {
    expect(states('declined')).toEqual(['done', 'done', 'done', 'upcoming'])
    expect(claimProgress('declined', [])[2].title).toBe('Declined')
  })

  it('places assessment and investigation with the insurer, and repairs and write-off after the decision', () => {
    for (const status of ['assessment_scheduled', 'assessment_report_received', 'under_investigation']) {
      expect(states(status)).toEqual(['done', 'done', 'current', 'upcoming'])
    }
    for (const status of ['repair_in_progress', 'repair_completed', 'vehicle_write_off']) {
      expect(states(status)).toEqual(['done', 'done', 'done', 'current'])
    }
    expect(claimProgress('vehicle_write_off', [])[2].title).toBe('Written off')
    expect(claimProgress('repair_completed', [])[2].title).toBe('Approved')
  })

  it('sends a reopened claim back to step 2', () => {
    expect(states('reopened')).toEqual(['done', 'current', 'upcoming', 'upcoming'])
  })

  it('uses the earliest time each step was reached', () => {
    const steps = claimProgress('submitted_to_insurer', history([
      ['submitted_to_insurer', '2026-12-03T09:00:00+00:00'],
      ['document_pending', '2026-12-01T13:30:00+00:00'],
      ['claim_notified', '2026-12-02T08:00:00+00:00'],
    ]))
    expect(steps[0].at).toBe('2026-12-01T13:30:00+00:00')
    expect(steps[1].at).toBe('2026-12-03T09:00:00+00:00')
    expect(steps[3].at).toBeNull()
  })
})

describe('brokersuiteClaimProgress', () => {
  const pending = {
    acknowledgementStatus: 'pending',
    label: 'Pending Acknowledgement',
    date: '2026-12-11T08:03:14+03:00',
    waitingOn: { code: 'broker', label: 'Broker' },
    reviewSeconds: 307,
    reviewComplete: false,
    rejectionReason: null,
    expectedTurnaroundDays: null,
    history: [{ event: 'received', label: 'Claim received', date: '2026-12-11T08:03:14+03:00' }],
  }

  it('ticks step 1 and waits on acknowledgement while pending', () => {
    const steps = brokersuiteClaimProgress(pending)
    expect(steps.map((step) => step.state)).toEqual(['done', 'current', 'upcoming', 'upcoming'])
    expect(steps[1].hint).toContain('Waiting on Broker')
    expect(steps[1].hint).toContain('5 min')
    expect(formatReviewWait(307)).toBe('5 min')
  })

  it('flags a pending claim after 24 hours', () => {
    const steps = brokersuiteClaimProgress({ ...pending, reviewSeconds: 24 * 60 * 60 })
    expect(steps[1].hint).toContain('Over 24 hours')
  })

  it('moves an acknowledged claim toward decision using the live label', () => {
    const steps = brokersuiteClaimProgress({
      ...pending,
      acknowledgementStatus: 'acknowledged',
      label: 'Under Assessment',
      waitingOn: { code: 'underwriter', label: 'Underwriter' },
      reviewComplete: true,
    })
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'current', 'upcoming'])
    expect(steps[1].title).toBe('Under Assessment')
    expect(steps[2].hint).toBe('Waiting on Underwriter')
  })

  it('shows Not Accepted and the rejection reason', () => {
    const steps = brokersuiteClaimProgress({
      ...pending,
      acknowledgementStatus: 'rejected',
      label: 'Not Accepted',
      rejectionReason: 'Policy not in force',
      waitingOn: null,
      reviewComplete: true,
    })
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'done', 'upcoming'])
    expect(steps[2].title).toBe('Not Accepted')
    expect(steps[2].hint).toBe('Policy not in force')
  })
})

describe('normalizePolicyClaims', () => {
  it('keeps the local uuid when Acensure already saved the claim', () => {
    const rows = normalizePolicyClaims({
      data: [
        {
          uuid: 'local-1',
          claim_no: 'BRK/CLM/2026/0012',
          claim_type: 'Windscreen Claim',
          acknowledgement_status: 'pending',
          status_label: 'Pending Acknowledgement',
          waiting_on: { code: 'broker', label: 'Broker' },
          received_at: '2026-12-11T08:03:14+03:00',
          can_open: true,
        },
        {
          uuid: null,
          claim_no: 'BRK/CLM/2026/0099',
          claim_type: 'Theft Claim',
          status_label: 'Pending Acknowledgement',
          can_open: false,
        },
      ],
      pagination: { current_page: 1, last_page: 1, per_page: 25, total: 2 },
    })

    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      uuid: 'local-1',
      claimNo: 'BRK/CLM/2026/0012',
      waitingOnLabel: 'Broker',
      canOpen: true,
    })
    expect(rows[1]).toMatchObject({
      uuid: null,
      claimNo: 'BRK/CLM/2026/0099',
      canOpen: false,
    })
  })
})

describe('documentsProgress', () => {
  const slot = (id: string, state: string) => ({
    id,
    label: id,
    state,
    mandatory: true,
    requestNote: null,
    downloadUrl: null,
    templateUrl: null,
    exampleUrl: null,
    fileName: null,
    slotKey: null,
    certificateInvoiceId: null,
  })

  it('counts linked, received and accepted slots and lists the ones to request', () => {
    const progress = documentsProgress([
      slot('a', 'linked'),
      slot('b', 'received'),
      slot('c', 'pending'),
      slot('d', 'requested'),
      slot('e', 'rejected'),
      slot('f', 'accepted'),
      slot('g', 'pending'),
    ])
    expect(progress.linked).toBe(3)
    expect(progress.total).toBe(7)
    expect(progress.percent).toBe(43)
    expect(progress.toRequest.map((item) => item.id)).toEqual(['c', 'e', 'g'])
  })

  it('handles an empty list', () => {
    expect(documentsProgress([])).toMatchObject({ linked: 0, total: 0, percent: 0, toRequest: [] })
  })
})

describe('emailLogCounts', () => {
  it('counts sent, queued and failed mails', () => {
    const log = (status: string) => ({
      id: status,
      subject: '',
      recipients: '',
      to: [],
      cc: [],
      body: '',
      template: null,
      status,
      senderName: null,
      isAuto: false,
      at: null,
    })
    expect(emailLogCounts([log('sent'), log('sent'), log('queued'), log('failed')])).toEqual({
      delivered: 2,
      queued: 1,
      failed: 1,
    })
  })
})

describe('splitClaimNumber', () => {
  it('splits after the last dash', () => {
    expect(splitClaimNumber('CL-ACENTRIA-MTR-12/2026/00002')).toEqual({
      prefix: 'CL-ACENTRIA-MTR-',
      sequence: '12/2026/00002',
    })
    expect(splitClaimNumber('CLM99')).toEqual({ prefix: 'CLM99', sequence: '' })
  })
})

describe('Nairobi date and time helpers', () => {
  it('shows the time in Nairobi (UTC+3)', () => {
    expect(formatClaimTime('2026-12-02T18:14:00Z')).toBe('21:14')
    expect(formatClaimTime('nonsense')).toBe('—')
  })

  it('formats date and time together', () => {
    expect(formatClaimDateTime('2026-12-01T13:30:00Z')).toBe('01 Dec 2026 · 16:30')
    expect(formatClaimDateTime(undefined)).toBe('—')
  })

  it('builds the audit stamp with weekday', () => {
    expect(formatClaimStamp('2026-12-02T18:14:00Z')).toBe('Wed 02 Dec 2026 · 21:14')
    expect(formatClaimStamp(null)).toBe('—')
  })

  it('rolls the date over at Nairobi midnight', () => {
    expect(nairobiDateTime('2026-12-02T22:30:00Z')?.date).toBe('2026-12-03')
  })
})

describe('confirmationMessage', () => {
  it('reads requires_confirmation and warnings for confirm_warnings resubmit', () => {
    const message = confirmationMessage({
      response: {
        data: {
          message: 'Warnings apply',
          data: {
            requires_confirmation: true,
            warnings: ['Mandatory documents are still outstanding'],
          },
        },
      },
    })
    expect(message).toMatch(/outstanding/i)
  })
})

describe('detectSearchTerm', () => {
  it('recognises emails, registrations and policy numbers', () => {
    expect(detectSearchTerm('jane@example.com')).toBe('email')
    expect(detectSearchTerm('KDP 936S')).toBe('registration')
    expect(detectSearchTerm('kcz-112a')).toBe('registration')
    expect(detectSearchTerm('Q-MTR-2026-000010')).toBe('policy')
    expect(detectSearchTerm('POL-0060/2026')).toBe('policy')
  })

  it('returns null for empty or unclear text', () => {
    expect(detectSearchTerm('   ')).toBeNull()
    expect(detectSearchTerm('jane')).toBeNull()
  })
})

describe('claims dashboard formatting', () => {
  it('shortens big amounts', () => {
    expect(formatCompactAmount(38_400_000)).toBe('38.4M')
    expect(formatCompactAmount(3_450_000)).toBe('3.45M')
    expect(formatCompactAmount(9_200)).toBe('9.2K')
    expect(formatCompactAmount(450)).toBe('450')
  })

  it('formats whole shillings', () => {
    expect(formatKes(2000000)).toBe('KES 2,000,000')
    expect(formatKes(null)).toBe('—')
  })
})

describe('normalizeClaimsDashboard', () => {
  const body = {
    data: {
      currency: 'KES',
      header: { open: 2, due_this_week: 1, my_queue: 1 },
      kpis: {
        open_claims: { count: 2, new_this_week: 3, insurers: 1 },
        exposure: { amount: 1500, largest: { claim_number: 'CL-1', registration_number: 'KDP936S', amount: 1000 } },
        overdue: { past_sla: 1, due_soon: 1, due_soon_days: 2 },
        settlement: { average_days: 10, target_days: 14, settled_count: 1 },
      },
      weekly: [{ week_start: '2026-08-09', count: 3, amount: 1500 }],
      pipeline: [{ key: 'document_pending', label: 'Document Pending', count: 1, overdue: 1, amount: 1000 }],
      attention: [
        {
          key: 'past_sla',
          severity: 'critical',
          title: '1 claim past SLA',
          detail: 'Oldest: CL-1',
          count: 1,
          action: { label: 'Review', target: 'claims', filter: { tat: 'overdue' } },
        },
        {
          key: 'insurer_email_missing',
          severity: 'warning',
          title: '1 insurer missing claims email',
          detail: 'Britam',
          count: 1,
          action: { label: 'Fix', target: 'settings', filter: null },
        },
      ],
      by_loss_type: [{ label: 'Theft', count: 2 }],
    },
  }

  it('maps the API payload to camelCase', () => {
    const dashboard = normalizeClaimsDashboard(body)
    expect(dashboard?.header).toEqual({ open: 2, dueThisWeek: 1, myQueue: 1 })
    expect(dashboard?.openClaims.newThisWeek).toBe(3)
    expect(dashboard?.exposure.largest).toEqual({ claimNumber: 'CL-1', registration: 'KDP936S', amount: 1000 })
    expect(dashboard?.overdue).toEqual({ pastSla: 1, dueSoon: 1, dueSoonDays: 2 })
    expect(dashboard?.settlement.averageDays).toBe(10)
    expect(dashboard?.weekly[0]).toEqual({ weekStart: '2026-08-09', count: 3, amount: 1500 })
    expect(dashboard?.pipeline[0]).toMatchObject({ key: 'document_pending', count: 1, overdue: 1 })
    expect(dashboard?.byLossType).toEqual([{ label: 'Theft', count: 2 }])
  })

  it('keeps attention filters and targets', () => {
    const [review, fix] = normalizeClaimsDashboard(body)?.attention ?? []
    expect(review).toMatchObject({ severity: 'critical', target: 'claims', filter: { tat: 'overdue' }, actionLabel: 'Review' })
    expect(fix).toMatchObject({ severity: 'warning', target: 'settings', filter: null })
  })

  it('falls back to zeros and empty lists when parts are missing', () => {
    const dashboard = normalizeClaimsDashboard({ data: {} })
    expect(dashboard?.header.open).toBe(0)
    expect(dashboard?.exposure.largest).toBeNull()
    expect(dashboard?.settlement.averageDays).toBeNull()
    expect(dashboard?.pipeline).toEqual([])
    expect(normalizeClaimsDashboard(null)).toBeNull()
  })
})

describe('normalizeDashboardClaimRow', () => {
  it('adds claim type and est. loss to a claim row', () => {
    const row = normalizeDashboardClaimRow({
      uuid: 'u-1',
      claim_number: 'CL-1',
      status: 'document_pending',
      status_label: 'Document Pending',
      claim_type: 'Theft',
      claimant_name: 'Jane Insured',
      claimed_amount: '1000.00',
      currency: 'KES',
      handler: { id: 1, name: 'Josh Minga' },
      tat: { due_date: '2026-10-01', badge: 'overdue' },
    })
    expect(row).toMatchObject({
      uuid: 'u-1',
      claimType: 'Theft',
      estLoss: 1000,
      claimant_name: 'Jane Insured',
      handler_name: 'Josh Minga',
      tat_badge: 'overdue',
      tat_due_date: '2026-10-01',
    })
  })
})

describe('normalizeClaimsListSummary', () => {
  it('maps the list summary block', () => {
    const summary = normalizeClaimsListSummary({
      data: [],
      summary: {
        hero: { organization_name: 'LOLC', open: 3, exposure: 3500500, overdue: 1, closed_30d: 1, currency: 'KES' },
        quick_views: { all_open: 3, mine: 1, overdue: 1, due_this_week: 2, over_1m: 2 },
        stages: [{ key: 'document_pending', label: 'Document Pending', count: 1, overdue: 1, amount: 1500000 }],
        filters: { insurers: [{ id: 5, name: 'Britam' }, { name: 'No id' }] },
      },
    })
    expect(summary?.hero).toEqual({ organizationName: 'LOLC', open: 3, exposure: 3500500, overdue: 1, closed30d: 1, currency: 'KES' })
    expect(summary?.quickViews.over_1m).toBe(2)
    expect(summary?.stages[0]).toMatchObject({ key: 'document_pending', count: 1 })
    expect(summary?.insurers).toEqual([{ id: '5', name: 'Britam' }])
  })

  it('returns null without a summary', () => {
    expect(normalizeClaimsListSummary({ data: [] })).toBeNull()
  })
})

describe('normalizeDashboardClaimRow list fields', () => {
  it('reads insurer, documents and days remaining', () => {
    const row = normalizeDashboardClaimRow({
      uuid: 'u-2',
      claim_number: 'CL-2',
      status: 'document_pending',
      insurer_name: 'APA Insurance',
      documents: { received: 2, total: 6 },
      tat: { due_date: '2026-10-01', badge: 'overdue', days_remaining: -4 },
    })
    expect(row).toMatchObject({ insurerName: 'APA Insurance', documentsReceived: 2, documentsTotal: 6, daysRemaining: -4 })
  })
})

describe('readEmailPreview', () => {
  it('reads the insurer flag and flattens document files into attachment options', () => {
    const preview = readEmailPreview({
      data: {
        subject: 'Claim CL-1',
        body: '<p>Hello</p>',
        insurer_email_missing: true,
        attachments: [
          {
            id: 7,
            label: 'Repair estimate',
            files: [
              { id: 11, original_name: 'old.pdf', size: 1000, is_current: false },
              { id: 12, original_name: 'new.pdf', size: 2000, is_current: true },
            ],
          },
          { id: 8, label: 'Logbook', files: [] },
          { id: 9, label: 'ID', files: [{ original_name: 'no-id.pdf', size: 10 }] },
        ],
      },
    })
    expect(preview?.insurerEmailMissing).toBe(true)
    expect(preview?.attachments).toEqual([
      { fileId: 12, documentLabel: 'Repair estimate', fileName: 'new.pdf', size: 2000, isCurrent: true },
      { fileId: 11, documentLabel: 'Repair estimate', fileName: 'old.pdf', size: 1000, isCurrent: false },
    ])
  })

  it('defaults to no attachments and a known insurer email when the keys are absent', () => {
    const preview = readEmailPreview({ data: { subject: 'S', body: 'B' } })
    expect(preview).toMatchObject({ insurerEmailMissing: false, attachments: [], warnings: [] })
  })
})

describe('normalizeStatusCatalog', () => {
  it('groups reasons by status and keeps field settings', () => {
    const catalog = normalizeStatusCatalog({
      data: {
        statuses: [
          { value: 'registration_hold', label: 'Registration Hold', reasons: [] },
          {
            value: 'assessment_scheduled',
            label: 'Assessment / Inspection Scheduled',
            reasons: [{
              code: 'loss_assessor_appointed',
              label: 'Loss assessor appointed',
              sections: [
                {
                  key: 'assessor_details',
                  label: 'ASSESSOR DETAILS',
                  fields: [
                    { type: 'text', key: 'firm_name', label: 'Firm Name', required: true, placeholder: 'Enter firm name' },
                    { type: 'text', key: 'position', label: 'Position', required: false },
                    { type: 'unknown', key: 'skip_me', label: 'Skip' },
                  ],
                },
                { key: 'details', label: 'DETAILS', fields: [{ type: 'number', key: 'amount', label: 'Amount', currency: 'KES' }] },
              ],
            }],
          },
        ],
        description: { label: 'Description', required: true, max_length: 5000, help_text: 'Goes in the email' },
      },
    })

    expect(catalog.reasons.registration_hold).toEqual([])
    const reason = catalog.reasons.assessment_scheduled[0]
    expect(reason.code).toBe('loss_assessor_appointed')
    expect(reason.sections[0].fields.map((field) => field.key)).toEqual(['firm_name', 'position'])
    expect(reason.sections[0].fields[0]).toMatchObject({ required: true, placeholder: 'Enter firm name' })
    expect(reason.sections[0].fields[1].required).toBe(false)
    expect(reason.sections[1].fields[0]).toMatchObject({ type: 'number', currency: 'KES', required: false })
    expect(catalog.description).toMatchObject({ required: true, maxLength: 5000, helpText: 'Goes in the email' })
  })

  it('falls back to sensible description settings when the catalog is missing', () => {
    const catalog = normalizeStatusCatalog(undefined)
    expect(catalog.reasons).toEqual({})
    expect(catalog.description.required).toBe(true)
  })
})

describe('readStatusDetails', () => {
  it('reads text, file, number and missing-document items and drops empty sections', () => {
    const sections = readStatusDetails({
      sections: [
        {
          key: 'details',
          label: 'DETAILS',
          items: [
            { key: 'remittance', label: 'Remittance', type: 'file', value: { claim_document_file_id: 9, original_name: 'r.pdf', download_url: 'https://x/r.pdf' } },
            { key: 'date_paid', label: 'Date Paid', type: 'date', value: '2026-11-01' },
            { key: 'amount_settled', label: 'Amount Settled (KES)', type: 'number', value: 150000 },
            { key: 'missing_documents', label: 'Missing Document(s)', type: 'automated_list', value: [{ expected_document_id: 3, label: 'Logbook' }] },
            { key: 'broken', label: 'Broken', type: 'file', value: {} },
          ],
        },
        { key: 'empty', label: 'EMPTY', items: [] },
      ],
    })

    expect(sections).toHaveLength(1)
    expect(sections[0].items).toEqual([
      { key: 'remittance', label: 'Remittance', type: 'file', value: { fileId: 9, fileName: 'r.pdf', downloadUrl: 'https://x/r.pdf' } },
      { key: 'date_paid', label: 'Date Paid', type: 'date', value: '2026-11-01' },
      { key: 'amount_settled', label: 'Amount Settled (KES)', type: 'number', value: 150000 },
      { key: 'missing_documents', label: 'Missing Document(s)', type: 'automated_list', value: [{ expectedDocumentId: 3, label: 'Logbook' }] },
    ])
  })

  it('returns nothing for free-text reasons', () => {
    expect(readStatusDetails(null)).toEqual([])
  })
})

describe('status change response', () => {
  it('reads the email preview and the files to tick from the status response', () => {
    const preview = readEmailPreview({
      data: {
        uuid: 'abc',
        status: 'assessment_report_received',
        email_preview: {
          template: 'status_update',
          subject: 'Claim CL-1 is now Assessment Report Received',
          body: '<p>Report attached</p>',
          insurer_email_missing: false,
          attachments: [{ label: 'Assessment Report', files: [{ id: 12, original_name: 'report.pdf', size: 100, is_current: true }] }],
          selected_attachment_ids: [12],
        },
      },
    })

    expect(preview).toMatchObject({
      template: 'status_update',
      subject: 'Claim CL-1 is now Assessment Report Received',
      selectedAttachmentIds: [12],
    })
    expect(preview?.attachments[0].fileId).toBe(12)
  })

  it('reads missing documents and history details from the claim detail', () => {
    const claim = normalizeClaimDetail({
      data: {
        uuid: 'abc',
        claim_number: 'CL-1',
        status: 'document_pending',
        missing_documents: [{ id: 4, label: 'Police Abstract', is_mandatory: true }],
        status_history: [{
          id: 1,
          from_status: 'claim_notified',
          to_status: 'document_pending',
          reason: 'Missing document(s) flagged',
          reason_code: 'missing_documents_flagged',
          description: 'Please share them',
          details: { sections: [{ key: 'details', label: 'DETAILS', items: [{ key: 'missing_documents', label: 'Missing Document(s)', type: 'automated_list', value: [{ expected_document_id: 4, label: 'Police Abstract' }] }] }] },
          created_at: '2026-10-03T10:00:00+03:00',
        }],
      },
    })

    expect(claim?.missingDocuments).toEqual([{ id: '4', label: 'Police Abstract', mandatory: true }])
    expect(claim?.history[0]).toMatchObject({ reasonCode: 'missing_documents_flagged', description: 'Please share them' })
    expect(claim?.history[0].details[0].items[0].type).toBe('automated_list')
  })
})

describe('nextStatusLabel', () => {
  const allowed = [
    { value: 'claim_notified', label: 'Claim Notified / Logged' },
    { value: 'document_pending', label: 'Documents Incomplete – Awaiting' },
    { value: 'assessment_scheduled', label: 'Assessment / Inspection Scheduled' },
    { value: 'declined', label: 'Declined' },
  ]

  it('names the status after the current one', () => {
    expect(nextStatusLabel('document_pending', allowed)).toBe('Assessment / Inspection Scheduled')
  })

  it('uses the first option when the current status is not in the list (closed claim → reopen)', () => {
    expect(nextStatusLabel('settled', [{ value: 'reopened', label: 'Claim Reopened' }])).toBe('Claim Reopened')
  })

  it('has nothing next for a declined claim', () => {
    expect(nextStatusLabel('declined', [])).toBeNull()
  })

  it('returns null at the end of the list or when nothing is allowed', () => {
    expect(nextStatusLabel('declined', allowed)).toBeNull()
    expect(nextStatusLabel('settled', [])).toBeNull()
  })
})
