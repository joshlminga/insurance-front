import { Button } from '@/components/ui/button'
import { EROUTES } from '@/utils/enums'
import { Search } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ClaimHeroShell } from '../claim-ui'

type Bs360SearchHeroProps = {
  policy: string
  plate: string
  onPolicyChange: (value: string) => void
  onPlateChange: (value: string) => void
  onSearch: () => void
  isSearching: boolean
  /** Stats or extra content below the search bar (optional). */
  footer?: ReactNode
}

/**
 * Dark hero for BrokerSuite360 registration — same shell as the motor claims dashboard.
 */
export function Bs360SearchHero({
  policy,
  plate,
  onPolicyChange,
  onPlateChange,
  onSearch,
  isSearching,
  footer,
}: Bs360SearchHeroProps) {
  const canSearch = policy.trim().length >= 2 && plate.trim().length >= 2

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (canSearch && !isSearching) {
      onSearch()
    }
  }

  return (
    <ClaimHeroShell>
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
            Motor search · BrokerSuite360
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            BrokerSuite360 <span className="text-red-400">claim registration</span>
          </h2>
          <p className="mt-1 text-sm text-white/60">
            <Link to={EROUTES.CLAIMS} className="underline-offset-2 hover:underline">
              Dashboard
            </Link>
            {' · '}
            <Link to={EROUTES.CLAIMS_LIST} className="underline-offset-2 hover:underline">
              All claims
            </Link>
          </p>
          <p className="mt-2 text-sm text-white/50">
            Enter policy number and vehicle plate. Acensure and BrokerSuite360 are checked together.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-2 rounded-2xl bg-white p-2 text-foreground shadow-lg ring-1 ring-[#C20C0C]/60 sm:flex-row sm:items-center sm:gap-3 sm:pl-4"
        >
          <Search className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
          <label className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-[1.2]">
            <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:sr-only">
              Policy
            </span>
            <input
              value={policy}
              onChange={(event) => onPolicyChange(event.target.value)}
              placeholder="Policy e.g. POL-0006/2026"
              aria-label="Policy number"
              className="w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-[#C20C0C]/40 sm:border-0 sm:bg-transparent sm:px-0 sm:py-2 sm:text-base"
            />
          </label>
          <div className="hidden h-8 w-px bg-border sm:block" aria-hidden />
          <label className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:sr-only">
              Number plate
            </span>
            <input
              value={plate}
              onChange={(event) => onPlateChange(event.target.value)}
              placeholder="Number plate e.g. KAE021E"
              aria-label="Vehicle number plate"
              className="w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#C20C0C]/40 sm:border-0 sm:bg-transparent sm:px-0 sm:py-2 sm:text-base"
            />
          </label>
          <Button
            type="submit"
            disabled={!canSearch || isSearching}
            className="w-full shrink-0 rounded-xl bg-[#0d1220] px-5 hover:bg-[#0d1220]/90 sm:w-auto"
          >
            {isSearching ? 'Searching…' : 'Search'}
          </Button>
        </form>

        {footer}
      </div>
    </ClaimHeroShell>
  )
}