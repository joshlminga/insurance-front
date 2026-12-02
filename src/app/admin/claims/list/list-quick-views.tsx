import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { ClaimQuickView } from '@/utils/claims'
import { QUICK_VIEWS, SORT_OPTIONS, type ListSort } from './list-filters'

/**
 * "Quick views" pills with their counts, plus the sort dropdown.
 * The counts come from the API and ignore the other filters, so they stay the same while you narrow the list.
 */
export function ListQuickViews({
  counts,
  active,
  onSelect,
  sort,
  onSortChange,
}: {
  counts: Record<ClaimQuickView, number> | null
  active: ClaimQuickView | null
  onSelect: (view: ClaimQuickView) => void
  sort: ListSort
  onSortChange: (sort: ListSort) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Quick views:</span>
        {QUICK_VIEWS.map((view) => {
          const isActive = active === view.value
          const count = counts?.[view.value]
          const isAlert = view.value === 'overdue' && (count ?? 0) > 0
          return (
            <button
              key={view.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(view.value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold transition',
                isActive
                  ? 'border-[#0d1220] bg-[#0d1220] text-white'
                  : isAlert
                    ? 'border-red-200 bg-red-50 text-[#C20C0C] hover:bg-red-100'
                    : 'border-border/70 bg-background hover:bg-muted',
              )}
            >
              {view.label}
              {count != null && ` · ${count}`}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        Sort by
        <Select value={sort} onValueChange={(next) => onSortChange(next as ListSort)}>
          <SelectTrigger aria-label="Sort claims" className="h-8 w-auto gap-1 border-0 bg-transparent px-1 font-semibold text-foreground shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
