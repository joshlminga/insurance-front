import { cn } from '@/lib/utils'
import { insurerInitials, type ClaimSettingsInsurer } from '@/utils/claims'
import { Building2, Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ClaimSurface } from '../claim-ui'

const VISIBLE_ROWS = 8

type Filter = 'all' | 'set' | 'missing'

/** Navy (selected) or grey initials tile used for insurers across the settings page. */
export function InsurerAvatar({ name, dark = false, size = 'md' }: { name: string; dark?: boolean; size?: 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl font-bold',
        size === 'lg' ? 'size-14 rounded-2xl text-base' : 'size-10 text-xs',
        dark ? 'bg-[#0d1220] text-white' : 'border border-border/60 bg-muted/50 text-foreground',
      )}
    >
      {insurerInitials(name)}
    </span>
  )
}

/**
 * Left-hand insurer picker shared by the Insurer email and Document requirements tabs.
 * `mode` decides the second line and the marker on the right of each row.
 */
export function SettingsInsurerList({
  mode,
  insurers,
  totals,
  isLoading,
  selectedId,
  onSelect,
}: {
  mode: 'email' | 'requirements'
  insurers: ClaimSettingsInsurer[]
  totals: { insurers: number; emailsSet: number }
  isLoading: boolean
  selectedId: string
  onSelect: (id: string) => void
}) {
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [showAll, setShowAll] = useState(false)

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase()
    return insurers.filter((insurer) => {
      if (filter === 'set' && !insurer.claimsEmail) return false
      if (filter === 'missing' && insurer.claimsEmail) return false
      if (!needle) return true
      return insurer.name.toLowerCase().includes(needle) || insurer.claimsEmail.toLowerCase().includes(needle)
    })
  }, [insurers, term, filter])

  const visible = showAll ? filtered : filtered.slice(0, VISIBLE_ROWS)
  const missing = totals.insurers - totals.emailsSet
  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `All ${totals.insurers}` },
    { value: 'set', label: `Set ${totals.emailsSet}` },
    { value: 'missing', label: `Missing ${missing}` },
  ]

  return (
    <ClaimSurface rounded="3xl" className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold tracking-tight">Insurers</h3>
          <p className="text-sm text-muted-foreground">Pick an insurer to configure.</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
          <Building2 className="size-4" />
        </span>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search insurers..."
          className="h-11 w-full rounded-full border border-border/70 bg-background pl-10 pr-4 text-sm outline-none focus:border-[#C20C0C]/60 focus:ring-2 focus:ring-[#C20C0C]/15"
        />
      </label>

      <div className="inline-flex w-fit rounded-full bg-muted p-1">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium',
              filter === item.value ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-2xl bg-muted/50" />
          ))
        ) : visible.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">No insurers match.</p>
        ) : (
          visible.map((insurer) => {
            const selected = insurer.id === selectedId
            const isMissing = !insurer.claimsEmail
            return (
              <button
                key={insurer.id}
                type="button"
                onClick={() => onSelect(insurer.id)}
                className={cn(
                  'flex items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left transition-colors',
                  selected ? 'border-[#C20C0C] bg-red-50/60' : 'border-transparent hover:bg-muted/40',
                )}
              >
                <InsurerAvatar name={insurer.name} dark={selected} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{insurer.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {mode === 'requirements'
                      ? `${insurer.requirementsCount} ${insurer.requirementsCount === 1 ? 'requirement' : 'requirements'}`
                      : insurer.claimsEmail || 'No claims email set'}
                  </span>
                </span>
                {mode === 'requirements' ? (
                  <span
                    className={cn(
                      'flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold',
                      selected ? 'bg-[#0d1220] text-white' : 'border border-border/60 bg-muted/50',
                    )}
                  >
                    {insurer.requirementsCount}
                  </span>
                ) : isMissing ? (
                  <span className="rounded-full border border-red-200 bg-red-50 px-3 py-0.5 text-sm font-medium text-[#C20C0C]">
                    Missing
                  </span>
                ) : (
                  <span className="flex size-6 items-center justify-center rounded-full bg-[#0d1220] text-white">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            )
          })
        )}
      </div>

      {filtered.length > VISIBLE_ROWS ? (
        <p className="text-center text-sm text-muted-foreground">
          Showing {visible.length} of {filtered.length} ·{' '}
          <button type="button" className="font-semibold text-[#C20C0C] hover:underline" onClick={() => setShowAll((value) => !value)}>
            {showAll ? 'Show less' : 'Show all'}
          </button>
        </p>
      ) : null}
    </ClaimSurface>
  )
}
