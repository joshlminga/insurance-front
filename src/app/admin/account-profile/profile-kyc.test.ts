import { describe, expect, it } from 'vitest'
import { buildProfileKycFormData, normalizeProfileKyc } from '@/app/admin/account-profile/profile-kyc'

describe('profile KYC', () => {
  it('normalizes the API payload', () => {
    expect(normalizeProfileKyc({ data: { kyc: { tax_pin: 'A123456789B', id_type: '', id_number: '123', id_certificate: 'users/kyc/id.pdf' } } })).toEqual({
      tax_pin: 'A123456789B',
      id_type: null,
      id_number: '123',
      tax_pin_certificate: null,
      id_certificate: 'users/kyc/id.pdf',
    })
  })

  it('sends only filled fields, uppercasing the PIN', () => {
    const file = new File(['x'], 'pin.pdf', { type: 'application/pdf' })
    const formData = buildProfileKycFormData({ tax_pin: ' a123456789b ', id_type: 'NationalID', id_number: '', tax_certificate: file })

    expect(formData.get('tax_pin')).toBe('A123456789B')
    expect(formData.has('id_number')).toBe(false)
    expect(formData.has('id_type')).toBe(false)
    expect(formData.get('tax_certificate')).toBe(file)
  })
})
