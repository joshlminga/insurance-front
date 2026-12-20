export const PROFILE_KYC_URL = 'profile/kyc'

export type ProfileKyc = {
  tax_pin: string | null
  id_type: string | null
  id_number: string | null
  tax_pin_certificate: unknown
  id_certificate: unknown
}

export type ProfileKycInput = {
  tax_pin: string
  id_type: string
  id_number: string
  tax_certificate?: File | null
  id_document?: File | null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null

/** Reads GET/POST profile/kyc (`{ data: { kyc: {...} } }`). */
export function normalizeProfileKyc(body: unknown): ProfileKyc {
  const data = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {}
  const kyc = isRecord(data.kyc) ? data.kyc : {}

  return {
    tax_pin: stringOrNull(kyc.tax_pin),
    id_type: stringOrNull(kyc.id_type),
    id_number: stringOrNull(kyc.id_number),
    tax_pin_certificate: kyc.tax_pin_certificate ?? null,
    id_certificate: kyc.id_certificate ?? null,
  }
}

/** Multipart body: blank text fields and missing files are left out so saved values are kept. */
export function buildProfileKycFormData(input: ProfileKycInput): FormData {
  const formData = new FormData()
  const taxPin = input.tax_pin.trim().toUpperCase()
  const idNumber = input.id_number.trim()

  if (taxPin) formData.append('tax_pin', taxPin)
  if (idNumber) {
    formData.append('id_number', idNumber)
    if (input.id_type) formData.append('id_type', input.id_type)
  }
  if (input.tax_certificate instanceof File) formData.append('tax_certificate', input.tax_certificate)
  if (input.id_document instanceof File) formData.append('id_document', input.id_document)

  return formData
}
