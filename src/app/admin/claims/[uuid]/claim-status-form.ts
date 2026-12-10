import type { StatusCatalog, StatusReason } from '@/utils/claims'
import { z } from 'zod'

/** Statuses that need the insurer claim number first (ClaimStatus::requiresInsurerClaimNumber on the API). */
export const NEEDS_INSURER_NUMBER = ['approved', 'settled', 'vehicle_write_off']

export type StatusFormValues = {
  status: string
  reason_code: string
  /** Free-text reason, only for statuses without catalog reasons (hold, notified, reopened). */
  reason: string
  description: string
  details: Record<string, string | File | undefined>
}

export const emptyStatusValues: StatusFormValues = { status: '', reason_code: '', reason: '', description: '', details: {} }

/** Zod schema for the chosen status and reason. Rebuilt on every validation, because the fields depend on both. */
export function buildStatusSchema(catalog: StatusCatalog, status: string, reasonCode: string) {
  const reasons = catalog.reasons[status] ?? []
  const reason = reasons.find((item) => item.code === reasonCode)
  const detailShape: Record<string, z.ZodTypeAny> = {}

  for (const field of reason?.sections.flatMap((section) => section.fields) ?? []) {
    if (field.type === 'automated_list') continue
    const message = `Enter the ${field.label.toLowerCase()}`
    if (field.type === 'file') {
      const file = z.instanceof(File, { message: `Choose the ${field.label.toLowerCase()} file` })
      detailShape[field.key] = field.required ? file : file.optional()
      continue
    }
    let text = z.string().trim()
    if (field.type === 'number') {
      text = text.regex(/^\d*(\.\d+)?$/, 'Enter a valid amount')
    }
    detailShape[field.key] = field.required ? text.min(1, message) : text.optional()
  }

  const description = z.string().trim().max(catalog.description.maxLength)

  return z.object({
    status: z.string().min(1, 'Choose the next status'),
    reason_code: reasons.length ? z.string().min(1, 'Choose a reason') : z.string().optional(),
    reason: z.string().optional(),
    description: reasons.length && catalog.description.required
      ? description.min(1, 'Describe this status update')
      : description.optional(),
    details: z.object(detailShape).passthrough(),
  })
}

/** Multipart body for POST claims/{uuid}/status. Only the chosen reason's fields are sent. */
export function buildStatusFormData(
  values: StatusFormValues,
  reason: StatusReason | null,
  options: { confirmWarnings?: boolean } = {},
): FormData {
  const formData = new FormData()
  formData.append('status', values.status)

  if (reason) {
    formData.append('reason_code', reason.code)
    for (const field of reason.sections.flatMap((section) => section.fields)) {
      if (field.type === 'automated_list') continue
      const value = values.details[field.key]
      if (value instanceof File) {
        formData.append(`details[${field.key}]`, value)
      } else if (typeof value === 'string' && value.trim() !== '') {
        formData.append(`details[${field.key}]`, value.trim())
      }
    }
  } else if (values.reason.trim()) {
    formData.append('reason', values.reason.trim())
  }

  if (values.description.trim()) formData.append('description', values.description.trim())
  if (options.confirmWarnings) formData.append('confirm_warnings', '1')

  return formData
}
