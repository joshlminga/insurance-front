import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pageWindow } from './list-filters'

/** "Showing 1-9 of 16 in Docs pending" on the left, numbered page buttons on the right. */
export function ListPagination({
  page,
  lastPage,
  pageSize,
  total,
  shown,
  scope,
  onPage,
}: {
  page: number
  lastPage: number
  pageSize: number
  total: number
  /** How many rows are on this page. */
  shown: number
  /** Words after "in", e.g. "Docs pending" or "all open claims". */
  scope: string
  onPage: (page: number) => void
}) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = (page - 1) * pageSize + shown

  const buttonClass = 'grid size-8 place-items-center rounded-full border border-border/70 text-sm font-semibold'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-sm text-muted-foreground">
        Showing {from}–{to} of {total} in {scope}
      </p>

      {lastPage > 1 && (
        <nav className="flex items-center gap-1.5" aria-label="Pages">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            className={cn(buttonClass, 'hover:bg-muted disabled:opacity-40')}
          >
            <ChevronLeft className="size-4" />
          </button>

          {pageWindow(page, lastPage).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} className="px-1 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPage(item)}
                className={cn(buttonClass, item === page ? 'border-[#0d1220] bg-[#0d1220] text-white' : 'hover:bg-muted')}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            aria-label="Next page"
            disabled={page >= lastPage}
            onClick={() => onPage(page + 1)}
            className={cn(buttonClass, 'hover:bg-muted disabled:opacity-40')}
          >
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  )
}
