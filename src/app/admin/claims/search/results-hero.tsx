import { Button } from '@/components/ui/button'
import {
  SEARCH_TERM_LABELS,
  detectSearchTerm,
  formatDayMonthYear,
  todayInNairobi,
  type SearchResultsSummary,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { Search, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ClaimHeroShell } from '../claim-ui'

/** One of the three numbers in the top-right corner of the hero. */
function HeroStat({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="text-right">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</p>
      <p className={`text-3xl font-bold leading-tight ${accent ? 'text-red-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

type ResultsHeroProps = {
  /** The term that was searched (kept in the URL). Null before the first search. */
  query: string | null
  summary: SearchResultsSummary
  isFetching: boolean
  onSearch: (term: string) => void
  onClear: () => void
}

/**
 * Dark banner on the search results screen: stats, the search box and a one-line summary.
 * The parent gives this component key={query}, so the box refills when the term changes
 * from outside (for example "Search by client email instead").
 */
export function ResultsHero({ query, summary, isFetching, onSearch, onClear }: ResultsHeroProps) {
  // useState = a variable React watches. This one holds what is typed in the box right now.
  const [draft, setDraft] = useState(query ?? '')
  const detected = detectSearchTerm(draft)
  const canSearch = draft.trim().length >= 2

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault() // stop the browser from reloading the page
    if (canSearch) onSearch(draft.trim())
  }

  const clear = () => {
    setDraft('')
    onClear()
  }

  const policyWord = summary.found === 1 ? 'policy' : 'policies'

  return (
    <ClaimHeroShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
              Motor search · Results
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Motor <span className="text-red-400">claims</span>
            </h2>
            <p className="mt-1 text-sm text-white/60">
              <Link to={EROUTES.CLAIMS} className="underline-offset-2 hover:underline">Dashboard</Link>
              {' · '}
              <Link to={EROUTES.CLAIMS_LIST} className="underline-offset-2 hover:underline">All claims</Link>
            </p>
          </div>

          <div className="flex gap-8">
            <HeroStat label="Policies found" value={summary.found} />
            <HeroStat label="Active today" value={summary.activeToday} accent />
            <HeroStat label="Open claims" value={summary.openClaims} />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex items-center gap-3 rounded-2xl bg-white p-2 pl-4 text-foreground shadow-lg ring-1 ring-[#C20C0C]/60"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="KDP 936S, jane@example.com or POL-0060/2026"
            aria-label="Search by email, policy number or vehicle registration"
            className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground/70"
          />
          {detected && (
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#C20C0C] sm:inline-flex">
              Detected: {SEARCH_TERM_LABELS[detected]}
            </span>
          )}
          {draft && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          )}
          <Button
            type="submit"
            disabled={!canSearch || isFetching}
            className="rounded-xl bg-[#0d1220] px-5 hover:bg-[#0d1220]/90"
          >
            {isFetching ? 'Searching…' : 'Search →'}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-white/70">
            {query ? (
              <>
                <span className="font-semibold text-white">{summary.found} {policyWord} found</span>
                {' · '}
                {summary.activeToday} active today for <span className="font-semibold text-white">{query}</span>
              </>
            ) : (
              'Search by email, policy number or registration.'
            )}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">
            Today: {formatDayMonthYear(todayInNairobi())}
          </p>
        </div>
      </div>
    </ClaimHeroShell>
  )
}
