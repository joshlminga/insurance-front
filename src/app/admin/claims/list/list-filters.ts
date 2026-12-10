/**
 * Pure helpers for the All claims page (no React in here, so they are easy to test).
 *
 * The filters live in the page URL, e.g. /dashboard/claims/list?stage=document_pending&quick=overdue
 * That way a filtered view can be refreshed, bookmarked or sent to a colleague.
 * Anything left out of the URL means "the default".
 */
import type { ClaimQuickView, DashboardClaimRow, DashboardStageKey } from '@/utils/claims'

export type ListView = 'grid' | 'list'
export type ListSort = 'due' | 'newest' | 'amount'
export type DuePreset = '' | 'overdue' | 'today' | 'this_week' | 'next_30'

export type ListFilters = {
  q: string
  /** 'open' = every claim that is not closed, 'all' = including closed, or one exact ClaimStatus value. */
  status: string
  stage: DashboardStageKey | ''
  claimType: string
  handler: string
  insurer: string
  due: DuePreset
  quick: ClaimQuickView | ''
  sort: ListSort
  view: ListView
  page: number
}

export const DEFAULT_FILTERS: ListFilters = {
  q: '',
  status: 'open',
  stage: '',
  claimType: '',
  handler: '',
  insurer: '',
  due: '',
  quick: '',
  sort: 'due',
  view: 'grid',
  page: 1,
}

/** Cards per page for each view. */
export const PAGE_SIZE: Record<ListView, number> = { grid: 9, list: 20 }

export const STATUS_OPTIONS = [
  { value: 'open', label: 'All open' },
  { value: 'all', label: 'All (incl. closed)' },
  { value: 'registration_hold', label: 'Registration Hold' },
  { value: 'claim_notified', label: 'Claim Notified' },
  { value: 'document_pending', label: 'Document Pending' },
  { value: 'submitted_to_insurer', label: 'Submitted to Insurer' },
  { value: 'approved', label: 'Approved' },
  { value: 'reopened', label: 'Claim Reopened' },
  { value: 'declined', label: 'Declined' },
  { value: 'settled', label: 'Settled' },
] as const

export const DUE_OPTIONS: { value: DuePreset | 'any'; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'Next 7 days' },
  { value: 'next_30', label: 'Next 30 days' },
]

export const SORT_OPTIONS: { value: ListSort; label: string }[] = [
  { value: 'due', label: 'Due date' },
  { value: 'newest', label: 'Newest' },
  { value: 'amount', label: 'Amount' },
]

export const QUICK_VIEWS: { value: ClaimQuickView; label: string }[] = [
  { value: 'all_open', label: 'All open' },
  { value: 'mine', label: 'My queue' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'due_this_week', label: 'Due this week' },
  { value: 'over_1m', label: 'Over KES 1M' },
]

/** Pill colours per claim status (values are ClaimStatus on the API). */
export const STATUS_PILL: Record<string, string> = {
  registration_hold: 'border-amber-200 bg-amber-50 text-amber-800',
  claim_notified: 'border-border bg-muted/50 text-muted-foreground',
  document_pending: 'border-red-200 bg-red-50 text-[#C20C0C]',
  submitted_to_insurer: 'border-transparent bg-[#0d1220] text-white',
  assessment_scheduled: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  assessment_report_received: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  under_investigation: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  repair_in_progress: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  repair_completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  vehicle_write_off: 'border-red-200 bg-red-50 text-[#C20C0C]',
  reopened: 'border-blue-200 bg-blue-50 text-blue-800',
}

const STAGE_KEYS: DashboardStageKey[] = [
  'registration_hold',
  'claim_notified',
  'document_pending',
  'submitted_to_insurer',
  'assessment_scheduled',
  'assessment_report_received',
  'under_investigation',
  'approved',
  'repair_in_progress',
  'repair_completed',
  'vehicle_write_off',
]

/** Returns `value` when it is one of the allowed strings, otherwise the fallback. */
function oneOf<T extends string, F extends string>(value: string | null, allowed: readonly T[], fallback: F): T | F {
  return allowed.includes(value as T) ? (value as T) : fallback
}

/** URL -> filter object. Unknown or missing values fall back to the defaults. */
export function readFilters(params: URLSearchParams): ListFilters {
  const page = Number.parseInt(params.get('page') ?? '', 10)
  const status = params.get('status')

  return {
    q: params.get('q')?.trim() ?? '',
    status: status && STATUS_OPTIONS.some((option) => option.value === status) ? status : DEFAULT_FILTERS.status,
    stage: oneOf(params.get('stage'), STAGE_KEYS, ''),
    claimType: params.get('type') ?? '',
    handler: params.get('handler') ?? '',
    insurer: params.get('insurer') ?? '',
    due: oneOf(params.get('due'), ['overdue', 'today', 'this_week', 'next_30'] as const, ''),
    quick: oneOf(params.get('quick'), QUICK_VIEWS.map((view) => view.value), ''),
    sort: oneOf(params.get('sort'), ['due', 'newest', 'amount'] as const, DEFAULT_FILTERS.sort),
    view: oneOf(params.get('view'), ['grid', 'list'] as const, DEFAULT_FILTERS.view),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

/** Filter object -> URL. Values equal to the default are left out to keep the URL short. */
export function writeFilters(filters: ListFilters): URLSearchParams {
  const params = new URLSearchParams()
  const set = (key: string, value: string | number, fallback: string | number) => {
    if (value !== fallback && value !== '') params.set(key, String(value))
  }

  set('q', filters.q, DEFAULT_FILTERS.q)
  set('status', filters.status, DEFAULT_FILTERS.status)
  set('stage', filters.stage, '')
  set('type', filters.claimType, '')
  set('handler', filters.handler, '')
  set('insurer', filters.insurer, '')
  set('due', filters.due, '')
  set('quick', filters.quick, '')
  set('sort', filters.sort, DEFAULT_FILTERS.sort)
  set('view', filters.view, DEFAULT_FILTERS.view)
  set('page', filters.page, 1)
  return params
}

/** Filter object -> query string for GET claims. `undefined` values are left out by axios. */
export function toApiParams(filters: ListFilters): Record<string, string | number | undefined> {
  const isSpecificStatus = filters.status !== 'open' && filters.status !== 'all'
  return {
    page: filters.page,
    per_page: PAGE_SIZE[filters.view],
    summary: 1,
    sort: filters.sort,
    q: filters.q || undefined,
    open: filters.status === 'open' ? 1 : undefined,
    status: isSpecificStatus ? filters.status : undefined,
    stage: filters.stage || undefined,
    claim_type_id: filters.claimType || undefined,
    handler_id: filters.handler || undefined,
    insurer_id: filters.insurer || undefined,
    due: filters.due || undefined,
    quick: filters.quick || undefined,
  }
}

/** Which quick-view pill is lit. With no quick view chosen, "All open" is lit while Status is "All open". */
export function activeQuickView(filters: ListFilters): ClaimQuickView | null {
  if (filters.quick) return filters.quick
  return filters.status === 'open' ? 'all_open' : null
}

/** True when anything differs from the default view (shows the "Clear filters" button). */
export function hasActiveFilters(filters: ListFilters): boolean {
  return (
    filters.q !== '' ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.stage !== '' ||
    filters.claimType !== '' ||
    filters.handler !== '' ||
    filters.insurer !== '' ||
    filters.due !== '' ||
    filters.quick !== ''
  )
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-08" -> "Dec 08". Built from the text parts, so no time zone or browser language can change it. */
export function shortDate(iso: string | null): string {
  if (!iso) return '—'
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day || month > 12) return iso
  return `${SHORT_MONTHS[month - 1]} ${String(day).padStart(2, '0')}`
}

/** "Josh Minga" -> "JM". Used for the round handler avatars. */
export function initials(name: string | null): string {
  if (!name) return '?'
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export type DueLabel = { text: string; tone: 'late' | 'today' | 'normal' }

/** Bottom-right text on a claim: "4d late", "Today" or the due date. */
export function dueLabel(row: Pick<DashboardClaimRow, 'daysRemaining' | 'tat_due_date' | 'tat_badge'>): DueLabel {
  if (row.tat_badge === 'closed') return { text: 'Closed', tone: 'normal' }
  if (row.daysRemaining == null) return { text: shortDate(row.tat_due_date), tone: 'normal' }
  if (row.daysRemaining < 0) return { text: `${Math.abs(row.daysRemaining)}d late`, tone: 'late' }
  if (row.daysRemaining === 0) return { text: 'Today', tone: 'today' }
  return { text: shortDate(row.tat_due_date), tone: 'normal' }
}

export type SlaBadge = { label: string; tone: 'danger' | 'warning' }

/** The small pill in the top-right of a card. Nothing for claims that are on track. */
export function slaBadge(row: Pick<DashboardClaimRow, 'daysRemaining' | 'tat_badge'>): SlaBadge | null {
  if (row.tat_badge === 'overdue') return { label: 'Overdue', tone: 'danger' }
  if (row.tat_badge === 'due_soon') {
    return row.daysRemaining === 0
      ? { label: 'Due today', tone: 'danger' }
      : { label: 'Due soon', tone: 'warning' }
  }
  return null
}

/** Page buttons: 1 2 3 ... 9. Shows the first, last and the pages around the current one. */
export function pageWindow(current: number, last: number): (number | 'gap')[] {
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1)

  const pages = new Set([1, last, current - 1, current, current + 1])
  const sorted = [...pages].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b)

  const result: (number | 'gap')[] = []
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push('gap')
    result.push(page)
  })
  return result
}
