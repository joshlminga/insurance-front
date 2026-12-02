import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FILTERS,
  activeQuickView,
  dueLabel,
  hasActiveFilters,
  pageWindow,
  readFilters,
  slaBadge,
  toApiParams,
  writeFilters,
} from './list-filters'

describe('readFilters', () => {
  it('uses the defaults for an empty URL', () => {
    expect(readFilters(new URLSearchParams(''))).toEqual(DEFAULT_FILTERS)
  })

  it('reads known values and ignores unknown ones', () => {
    const filters = readFilters(
      new URLSearchParams('stage=document_pending&quick=overdue&view=list&sort=amount&page=3&status=nope&due=whenever'),
    )
    expect(filters).toMatchObject({
      stage: 'document_pending',
      quick: 'overdue',
      view: 'list',
      sort: 'amount',
      page: 3,
      status: 'open',
      due: '',
    })
  })

  it('treats a bad page number as page 1', () => {
    expect(readFilters(new URLSearchParams('page=-2')).page).toBe(1)
    expect(readFilters(new URLSearchParams('page=abc')).page).toBe(1)
  })
})

describe('writeFilters', () => {
  it('leaves defaults out of the URL', () => {
    expect(writeFilters(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('round-trips a filtered view', () => {
    const filters = { ...DEFAULT_FILTERS, stage: 'document_pending' as const, claimType: '4', q: 'KDB', page: 2 }
    expect(readFilters(writeFilters(filters))).toEqual(filters)
  })
})

describe('toApiParams', () => {
  it('asks for open claims with a summary by default', () => {
    expect(toApiParams(DEFAULT_FILTERS)).toMatchObject({
      open: 1,
      summary: 1,
      sort: 'due',
      per_page: 9,
      status: undefined,
    })
  })

  it('sends a specific status instead of open, and the list page size', () => {
    const params = toApiParams({ ...DEFAULT_FILTERS, status: 'settled', view: 'list' })
    expect(params.status).toBe('settled')
    expect(params.open).toBeUndefined()
    expect(params.per_page).toBe(20)
  })

  it('sends "all" as no status and no open flag', () => {
    const params = toApiParams({ ...DEFAULT_FILTERS, status: 'all' })
    expect(params.status).toBeUndefined()
    expect(params.open).toBeUndefined()
  })

  it('maps the dropdowns to API names', () => {
    const params = toApiParams({
      ...DEFAULT_FILTERS,
      claimType: '3',
      handler: '7',
      insurer: '9',
      due: 'this_week',
      quick: 'over_1m',
      stage: 'approved',
      q: 'jane',
    })
    expect(params).toMatchObject({
      claim_type_id: '3',
      handler_id: '7',
      insurer_id: '9',
      due: 'this_week',
      quick: 'over_1m',
      stage: 'approved',
      q: 'jane',
    })
  })
})

describe('activeQuickView and hasActiveFilters', () => {
  it('lights "All open" only while no quick view is chosen and Status is All open', () => {
    expect(activeQuickView(DEFAULT_FILTERS)).toBe('all_open')
    expect(activeQuickView({ ...DEFAULT_FILTERS, quick: 'mine' })).toBe('mine')
    expect(activeQuickView({ ...DEFAULT_FILTERS, status: 'settled' })).toBeNull()
  })

  it('detects changes from the default view', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, handler: '2' })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, view: 'list', page: 2 })).toBe(false)
  })
})

describe('dueLabel and slaBadge', () => {
  const base = { tat_due_date: '2026-12-08', tat_badge: 'on_track' as const }

  it('shows days late, today, or the date', () => {
    expect(dueLabel({ ...base, daysRemaining: -4 })).toEqual({ text: '4d late', tone: 'late' })
    expect(dueLabel({ ...base, daysRemaining: 0 })).toEqual({ text: 'Today', tone: 'today' })
    expect(dueLabel({ ...base, daysRemaining: 6 })).toEqual({ text: 'Dec 08', tone: 'normal' })
    expect(dueLabel({ tat_due_date: null, tat_badge: null, daysRemaining: null }).text).toBe('—')
    expect(dueLabel({ ...base, tat_badge: 'closed', daysRemaining: -4 }).text).toBe('Closed')
  })

  it('picks the card badge', () => {
    expect(slaBadge({ tat_badge: 'overdue', daysRemaining: -2 })).toEqual({ label: 'Overdue', tone: 'danger' })
    expect(slaBadge({ tat_badge: 'due_soon', daysRemaining: 0 })).toEqual({ label: 'Due today', tone: 'danger' })
    expect(slaBadge({ tat_badge: 'due_soon', daysRemaining: 2 })).toEqual({ label: 'Due soon', tone: 'warning' })
    expect(slaBadge({ tat_badge: 'on_track', daysRemaining: 9 })).toBeNull()
  })
})

describe('pageWindow', () => {
  it('lists every page when there are few', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3])
  })

  it('adds gaps for long lists', () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 'gap', 20])
    expect(pageWindow(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20])
    expect(pageWindow(20, 20)).toEqual([1, 'gap', 19, 20])
  })
})
