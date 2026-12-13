import { Button } from '@/components/ui/button'
import {
  SEARCH_TERM_LABELS,
  detectSearchTerm,
  type ClaimsDashboard,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { Car, FileText, Mail, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClaimHeroShell } from '../claim-ui'
import { readRecentSearches, rememberSearch } from './recent-searches'

/** Picks a small icon for a recent search chip, using the same guess as the "Detected" chip. */
function TermIcon({ term }: { term: string }) {
  const kind = detectSearchTerm(term)
  if (kind === 'email') return <Mail className="size-3" />
  if (kind === 'registration') return <Car className="size-3" />
  return <FileText className="size-3" />
}

/** One of the three numbers in the top-right corner of the hero. */
function HeroStat({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="text-right">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</p>
      <p className={`text-3xl font-bold leading-tight ${accent ? 'text-red-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

/**
 * Dark banner at the top of the dashboard: title, live counters and the search box.
 * The search does not run here. It sends the clerk to /claims/register?term=..., which
 * already knows how to look up a cover and open the claim form.
 */
export function DashboardHero({
  header,
  isBrokerSuite,
}: {
  header: ClaimsDashboard['header'] | null
  isBrokerSuite?: boolean
}) {
  const navigate = useNavigate()

  // useState = a variable React watches. Changing it with setTerm re-draws the component.
  const [term, setTerm] = useState('')
  const [policy, setPolicy] = useState('')
  const [plate, setPlate] = useState('')
  const [recent, setRecent] = useState<string[]>(() => readRecentSearches())

  const detected = detectSearchTerm(term)

  const runAcensureSearch = (value: string) => {
    const clean = value.trim()
    if (!clean) return
    setRecent(rememberSearch(clean))
    navigate(`${EROUTES.CLAIMS_REGISTER}?term=${encodeURIComponent(clean)}`)
  }

  const runBrokerSuiteSearch = () => {
    const policyClean = policy.trim()
    const plateClean = plate.trim()
    if (policyClean.length < 2 || plateClean.length < 2) return
    const params = new URLSearchParams({
      policy: policyClean,
      plate: plateClean,
    })
    navigate(`${EROUTES.CLAIMS_REGISTER}?${params.toString()}`)
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault() // stop the browser from reloading the page
    if (isBrokerSuite) {
      runBrokerSuiteSearch()
      return
    }
    runAcensureSearch(term)
  }

  const bs360Ready = policy.trim().length >= 2 && plate.trim().length >= 2

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <ClaimHeroShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">{today}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Motor <span className="text-red-400">claims</span>
            </h2>
            <p className="mt-1 text-sm text-white/60">
              {isBrokerSuite
                ? 'Enter policy number and vehicle plate to register via BrokerSuite360.'
                : "Type an email, policy number or registration — we'll work out what you're looking for."}
            </p>
          </div>

          <div className="flex gap-8">
            <HeroStat label="Open" value={header?.open ?? 0} />
            <HeroStat label="Due this week" value={header?.dueThisWeek ?? 0} accent />
            <HeroStat label="My queue" value={header?.myQueue ?? 0} />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className={
            isBrokerSuite
              ? 'flex flex-col gap-2 rounded-2xl bg-white p-2 text-foreground shadow-lg ring-1 ring-[#C20C0C]/60 sm:flex-row sm:items-center sm:gap-3 sm:pl-4'
              : 'flex items-center gap-3 rounded-2xl bg-white p-2 pl-4 text-foreground shadow-lg ring-1 ring-[#C20C0C]/60'
          }
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          {isBrokerSuite ? (
            <>
              <input
                value={policy}
                onChange={(event) => setPolicy(event.target.value)}
                placeholder="Policy number"
                aria-label="Policy number"
                className="min-w-0 flex-1 rounded-xl border border-border/80 bg-background px-3 py-2 text-sm outline-none sm:border-0 sm:bg-transparent sm:py-2 sm:text-base"
              />
              <div className="hidden h-8 w-px bg-border sm:block" aria-hidden />
              <input
                value={plate}
                onChange={(event) => setPlate(event.target.value)}
                placeholder="Number plate"
                aria-label="Vehicle number plate"
                className="min-w-0 flex-1 rounded-xl border border-border/80 bg-background px-3 py-2 text-sm outline-none sm:border-0 sm:bg-transparent sm:py-2 sm:text-base"
              />
              <Button
                type="submit"
                disabled={!bs360Ready}
                className="w-full rounded-xl bg-[#0d1220] px-5 hover:bg-[#0d1220]/90 sm:w-auto"
              >
                Search with BrokerSuite360
              </Button>
            </>
          ) : (
            <>
              <input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="KDP 936S, jane@example.com or Q-MTR-2026-000010"
                aria-label="Search by email, policy number or vehicle registration"
                className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground/70"
              />
              {detected && (
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#C20C0C] sm:inline-flex">
                  <TermIcon term={term} />
                  Detected: {SEARCH_TERM_LABELS[detected]}
                </span>
              )}
              <Button type="submit" disabled={!term.trim()} className="rounded-xl bg-[#0d1220] px-5 hover:bg-[#0d1220]/90">
                Search →
              </Button>
            </>
          )}
        </form>

        {!isBrokerSuite ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {recent.length > 0 && (
                <span className="mr-1 text-[10px] font-semibold uppercase tracking-widest text-white/50">Recent</span>
              )}
              {recent.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => runAcensureSearch(item)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80 transition hover:bg-white/15"
                >
                  <TermIcon term={item} />
                  {item}
                </button>
              ))}
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
              Try: email · policy no. · reg no.
            </p>
          </div>
        ) : null}
      </div>
    </ClaimHeroShell>
  )
}
