import { cn } from '@/lib/utils'
import { FileText, Mail, Send, Shield, type LucideIcon } from 'lucide-react'
import { ClaimHeroShell } from '../claim-ui'

export type SettingsTab = 'insurers' | 'documents' | 'templates' | 'handler'

/** One number in the top-right of the banner. */
function HeroStat({ label, value, suffix }: { label: string; value: string | number; suffix?: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</p>
      <p className="text-3xl font-bold leading-tight text-white">
        {value}
        {suffix ? <span className="text-lg font-semibold text-white/40"> {suffix}</span> : null}
      </p>
    </div>
  )
}

function HeroTab({
  active,
  icon: Icon,
  title,
  hint,
  count,
  onClick,
}: {
  active: boolean
  icon: LucideIcon
  title: string
  hint: string
  count: number | null
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-3 rounded-t-2xl px-5 py-4 text-left transition-colors',
        active ? 'bg-card text-foreground' : 'text-white/80 hover:bg-white/5',
      )}
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl',
          active ? 'bg-[#0d1220] text-white' : 'bg-white/10 text-white/70',
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-semibold">{title}</span>
        <span className={cn('text-xs', active ? 'text-muted-foreground' : 'text-white/50')}>{hint}</span>
      </span>
      {count !== null ? (
        <span
          className={cn(
            'ml-2 rounded-full px-2 py-0.5 text-xs font-semibold',
            active ? 'bg-[#C20C0C] text-white' : 'bg-white/10 text-white/80',
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  )
}

/** Dark banner at the top of Claims settings, with the three section tabs along its bottom edge. */
export function SettingsHero({
  tab,
  onTabChange,
  totals,
  requirementsCount,
  templatesCount,
}: {
  tab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
  totals: { insurers: number; emailsSet: number } | null
  requirementsCount: number | null
  templatesCount: number | null
}) {
  return (
    <ClaimHeroShell className="pb-0 md:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
            Motor claims · Configuration
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Claims <span className="text-red-400">settings</span>
          </h2>
          <p className="mt-1 text-sm text-white/60">
            Insurer email routing, document requirements, email templates and claim handler for motor claims.
          </p>
        </div>

        <div className="flex flex-wrap gap-8">
          <HeroStat label="Insurers" value={totals?.insurers ?? '—'} />
          <HeroStat
            label="Emails set"
            value={totals?.emailsSet ?? '—'}
            suffix={totals ? `/ ${totals.insurers}` : undefined}
          />
        </div>
      </div>

      <div role="tablist" className="mt-8 flex gap-2 overflow-x-auto">
        <HeroTab
          active={tab === 'insurers'}
          icon={Mail}
          title="Insurer email"
          hint="Where claim notices are sent"
          count={totals?.insurers ?? null}
          onClick={() => onTabChange('insurers')}
        />
        <HeroTab
          active={tab === 'documents'}
          icon={FileText}
          title="Document requirements"
          hint="Checklist per insurer"
          count={requirementsCount}
          onClick={() => onTabChange('documents')}
        />
        <HeroTab
          active={tab === 'templates'}
          icon={Send}
          title="Email templates"
          hint="Customer & insurer messages"
          count={templatesCount}
          onClick={() => onTabChange('templates')}
        />
        <HeroTab
          active={tab === 'handler'}
          icon={Shield}
          title="Claim Handled By"
          hint="Acensure360 or BrokerSuite360"
          count={null}
          onClick={() => onTabChange('handler')}
        />
      </div>
    </ClaimHeroShell>
  )
}
