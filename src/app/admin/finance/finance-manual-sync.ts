/**
 * Shared helpers for the Super Admin "Sync with Finance" row action.
 *
 * These functions do not call the API. They only:
 * - decide if the logged-in user may see the action
 * - pick the POST URL from the kind of table row
 * - write a short toast after the API answers
 *
 * Pages import the hook in use-finance-manual-sync.ts for the actual request.
 */
import { isPlatformSuperAdmin } from '@/auth/org-context'
import type { Abilities } from '@/auth/types'
import type { SingleActionsHandler, SubmitResponse } from '@/types/types'

/** Menu label shown on invoice, receipt, and transaction rows. */
export const FINANCE_MANUAL_SYNC_LABEL = 'Sync with Finance'

/**
 * Which finance table the row came from.
 * Each kind uses a different id field and a different sync URL.
 */
export type FinanceManualSyncKind =
  | 'invoice'
  | 'receipt'
  | 'invoice-transaction'
  | 'purchase-transaction'

/** Loose row shape used by the four finance lists. */
export type FinanceManualSyncRow = {
  id?: number | string | null
  invoice_id?: number | string | null
  purchase_id?: number | string | null
}

/** One step result returned by the API (partners, receivable, payable, etc.). */
type FinanceManualSyncStep = {
  status?: string | null
  message?: string | null
  receipt_reference?: string | null
}

/** Payload inside the sync API `data` field. */
export type FinanceManualSyncResult = {
  ok?: boolean
  skipped?: boolean
  invoice_id?: number
  purchase_id?: number
  partners?: FinanceManualSyncStep
  receivable?: FinanceManualSyncStep
  payable?: FinanceManualSyncStep
  receipts?: FinanceManualSyncStep[]
  invoices?: FinanceManualSyncStep[]
}

/** Toast choice after a completed / partial / skipped HTTP 200 response. */
export type FinanceManualSyncToast = {
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}

/**
 * True only for a platform super admin (`super_admin` role).
 * Org staff and other roles should not see "Sync with Finance".
 */
export function canShowFinanceManualSync(
  abilities: Abilities | null | undefined,
): boolean {
  return isPlatformSuperAdmin(abilities)
}

function hasId(value: number | string | null | undefined): value is number | string {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

/**
 * Pick the id that goes into the sync URL for this row kind.
 *
 * - Motor invoice report rows: row.id is the invoice id
 * - Per Invoice transaction rows: invoice_id, or id if invoice_id is missing
 * - Receipt rows: row.id is the receipt id
 * - Per Purchase transaction rows: purchase_id, or id if purchase_id is missing
 */
export function resolveFinanceManualSyncId(
  kind: FinanceManualSyncKind,
  row: FinanceManualSyncRow | null | undefined,
): number | string | null {
  if (!row) {
    return null
  }

  if (kind === 'invoice' || kind === 'receipt') {
    return hasId(row.id) ? row.id : null
  }

  if (kind === 'invoice-transaction') {
    if (hasId(row.invoice_id)) {
      return row.invoice_id
    }
    return hasId(row.id) ? row.id : null
  }

  if (hasId(row.purchase_id)) {
    return row.purchase_id
  }
  return hasId(row.id) ? row.id : null
}

/**
 * Build the POST path for one row.
 * Returns null when the row has no usable id (the page should toast instead of calling the API).
 */
export function buildFinanceManualSyncUrl(
  kind: FinanceManualSyncKind,
  row: FinanceManualSyncRow | null | undefined,
): string | null {
  const id = resolveFinanceManualSyncId(kind, row)
  if (id === null) {
    return null
  }

  if (kind === 'receipt') {
    return `finance/receipts/${id}/sync`
  }
  if (kind === 'purchase-transaction') {
    return `finance/purchases/${id}/sync`
  }
  // Motor invoices and Per Invoice transactions both sync by invoice id.
  return `finance/invoices/${id}/sync`
}

function stepSummaryPart(
  label: string,
  step: FinanceManualSyncStep | undefined,
): string | null {
  if (!step?.status) {
    return null
  }
  return `${label}: ${step.status}`
}

function listSummaryPart(
  label: string,
  steps: FinanceManualSyncStep[] | undefined,
): string | null {
  if (!Array.isArray(steps) || steps.length === 0) {
    return null
  }
  const statuses = steps
    .map((step) => step?.status)
    .filter((status): status is string => Boolean(status))
  if (statuses.length === 0) {
    return `${label}: ${steps.length}`
  }
  return `${label}: ${statuses.join(', ')}`
}

/**
 * Short list of what each finance step did, e.g.
 * "partners: ok, receivable: skipped, receipts: ok, failed"
 */
export function formatFinanceManualSyncStepSummary(
  data: FinanceManualSyncResult | null | undefined,
): string {
  if (!data) {
    return ''
  }

  const parts = [
    data.skipped ? 'skipped' : null,
    stepSummaryPart('partners', data.partners),
    stepSummaryPart('receivable', data.receivable),
    stepSummaryPart('payable', data.payable),
    listSummaryPart('receipts', data.receipts),
    listSummaryPart('invoices', data.invoices),
  ].filter((part): part is string => Boolean(part))

  return parts.join(', ')
}

/**
 * Combine the API message with the step summary for the toast text.
 * HTTP 200 can still mean skipped or a partial failure (`ok: false`).
 */
export function buildFinanceManualSyncToast(
  response: SubmitResponse | null | undefined,
): FinanceManualSyncToast {
  const apiMessage = response?.message?.trim() || 'Finance sync finished'
  const data = (response?.data ?? null) as FinanceManualSyncResult | null
  const summary = formatFinanceManualSyncStepSummary(data)
  const message = summary ? `${apiMessage} (${summary})` : apiMessage

  if (data?.skipped) {
    return { type: 'info', message }
  }
  if (data && data.ok === false) {
    return { type: 'warning', message }
  }
  return { type: 'success', message }
}

/**
 * True while THIS row is the one currently syncing.
 * Used by ActionColumn isRowLoading so only that row shows a spinner.
 */
export function isFinanceManualSyncRowLoading(
  isPending: boolean,
  pendingId: number | string | null | undefined,
  kind: FinanceManualSyncKind,
  row: FinanceManualSyncRow | null | undefined,
): boolean {
  if (!isPending || pendingId === null || pendingId === undefined) {
    return false
  }
  const rowId = resolveFinanceManualSyncId(kind, row)
  return rowId !== null && String(pendingId) === String(rowId)
}

/**
 * Build the ActionsHandlerMapping entry.
 * Returns an empty list when the user is not a platform super admin,
 * so pages can spread `...syncActions` safely.
 */
export function buildFinanceManualSyncActions<T extends FinanceManualSyncRow>(
  isSuperAdmin: boolean,
  onSelect: (row: T) => void,
): SingleActionsHandler<T>[] {
  if (!isSuperAdmin) {
    return []
  }

  return [
    {
      label: FINANCE_MANUAL_SYNC_LABEL,
      onSelect,
    },
  ]
}
