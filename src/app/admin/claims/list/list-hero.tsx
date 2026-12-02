import { formatCompactAmount, type ClaimsListSummary } from '@/utils/claims'
import { ClaimHeroShell } from '../claim-ui'

/** One number in the top-right of the banner. */
function HeroStat({ label, value, accent = false }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="text-right">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</p>
      <p className={`text-3xl font-bold leading-tight ${accent ? 'text-red-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

/** Dark banner at the top of All claims: title plus Open / Exposure / Overdue / Closed (30d). */
export function ListHero({ hero }: { hero: ClaimsListSummary['hero'] | null }) {
  return (
    <ClaimHeroShell>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
            {hero?.organizationName ? `${hero.organizationName} · Motor` : 'Motor'}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            All <span className="text-red-400">claims</span>
          </h2>
          <p className="mt-1 text-sm text-white/60">Every registered motor claim for this organisation, by stage.</p>
        </div>

        <div className="flex flex-wrap gap-8">
          <HeroStat label="Open" value={hero?.open ?? '—'} />
          <HeroStat
            label="Exposure"
            value={hero ? `${hero.currency} ${formatCompactAmount(hero.exposure)}` : '—'}
          />
          <HeroStat label="Overdue" value={hero?.overdue ?? '—'} accent />
          <HeroStat label="Closed (30d)" value={hero?.closed30d ?? '—'} />
        </div>
      </div>
    </ClaimHeroShell>
  )
}
