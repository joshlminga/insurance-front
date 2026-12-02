import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { LayoutGrid, List, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  DEFAULT_FILTERS,
  DUE_OPTIONS,
  STATUS_OPTIONS,
  hasActiveFilters,
  type ListFilters,
  type ListView,
} from './list-filters'

type Option = { value: string; label: string }

/**
 * A pill-shaped dropdown like "Status  All open". The pill turns dark when it is not on its default,
 * so the clerk can see at a glance which filters are on.
 *
 * Radix Select does not allow an empty string as a value, so "no filter" is sent around as 'any'.
 */
function FilterSelect({
  label,
  value,
  options,
  onChange,
  defaultValue = '',
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  defaultValue?: string
}) {
  const isActive = value !== defaultValue
  return (
    <Select value={value || 'any'} onValueChange={(next) => onChange(next === 'any' ? '' : next)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          'h-10 w-auto min-w-0 gap-2 rounded-full px-4 text-sm font-semibold shadow-none',
          isActive ? 'border-[#0d1220] bg-[#0d1220] text-white [&_svg]:text-white' : 'border-border/70 bg-background',
        )}
      >
        <span className={cn('font-normal', isActive ? 'text-white/70' : 'text-muted-foreground')}>{label}</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value || 'any'} value={option.value || 'any'}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Search box, the five dropdowns and the Grid / List switch. */
export function ListFilterBar({
  filters,
  onChange,
  onClear,
  claimTypes,
  handlers,
  insurers,
}: {
  filters: ListFilters
  /** Changes some filters. The page resets to page 1 for you. */
  onChange: (changes: Partial<ListFilters>) => void
  onClear: () => void
  claimTypes: Option[]
  handlers: Option[]
  insurers: Option[]
}) {
  // The text box keeps its own copy while typing; we tell the page only after a short pause.
  const [text, setText] = useState(filters.q)
  const [seenQ, setSeenQ] = useState(filters.q)
  const timer = useRef<number | undefined>(undefined)

  // Cancel a pending search if the clerk leaves the page, so it cannot pull them back here.
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // If the page changes q from outside (for example "Clear filters"), copy it into the box.
  if (filters.q !== seenQ) {
    setSeenQ(filters.q)
    setText(filters.q)
  }

  const onType = (value: string) => {
    setText(value)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onChange({ q: value.trim() }), 350)
  }

  const viewButton = (view: ListView, Icon: typeof LayoutGrid, label: string) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={filters.view === view}
      onClick={() => onChange({ view, page: filters.page })}
      className={cn(
        'grid size-8 place-items-center rounded-lg transition',
        filters.view === view ? 'bg-[#0d1220] text-white' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <Icon className="size-4" />
    </button>
  )

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/50 bg-card p-3 shadow-sm">
      <label className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-full border border-border/70 bg-background px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={text}
          onChange={(event) => onType(event.target.value)}
          placeholder="Claim, reg no. or claimant…"
          aria-label="Search claims"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
        />
      </label>

      <FilterSelect
        label="Status"
        value={filters.status}
        defaultValue={DEFAULT_FILTERS.status}
        options={STATUS_OPTIONS.map((option) => ({ ...option }))}
        onChange={(status) => onChange({ status: status || DEFAULT_FILTERS.status })}
      />
      <FilterSelect
        label="Loss type"
        value={filters.claimType}
        options={[{ value: '', label: 'Any' }, ...claimTypes]}
        onChange={(claimType) => onChange({ claimType })}
      />
      <FilterSelect
        label="Handler"
        value={filters.handler}
        options={[{ value: '', label: 'Anyone' }, ...handlers]}
        onChange={(handler) => onChange({ handler })}
      />
      <FilterSelect
        label="Insurer"
        value={filters.insurer}
        options={[{ value: '', label: 'All' }, ...insurers]}
        onChange={(insurer) => onChange({ insurer })}
      />
      <FilterSelect
        label="Due"
        value={filters.due}
        options={DUE_OPTIONS.map((option) => ({ value: option.value === 'any' ? '' : option.value, label: option.label }))}
        onChange={(due) => onChange({ due: due as ListFilters['due'] })}
      />

      {hasActiveFilters(filters) && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-[#C20C0C] hover:underline"
        >
          <X className="size-4" />
          Clear
        </button>
      )}

      <div className="ml-auto flex items-center gap-1 rounded-xl border border-border/70 p-1">
        {viewButton('grid', LayoutGrid, 'Grid view')}
        {viewButton('list', List, 'List view')}
      </div>
    </div>
  )
}
