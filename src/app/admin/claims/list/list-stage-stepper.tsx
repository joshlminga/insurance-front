import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatCompactAmount, type DashboardStage, type DashboardStageKey } from '@/utils/claims'

/**
 * Numbered stage cells: 1 Notified, 2 Docs pending ... Click one to show only that stage,
 * click it again to show every stage. The counts follow the other filters.
 */
export function ListStageStepper({
  stages,
  selected,
  onSelect,
}: {
  stages: DashboardStage[] | null
  selected: DashboardStageKey | ''
  onSelect: (stage: DashboardStageKey | '') => void
}) {
  if (!stages) {
    return <Skeleton className="h-24 rounded-2xl" />
  }

  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border/50 bg-card shadow-sm md:grid-cols-4 xl:grid-cols-6">
      {stages.map((stage, index) => {
        const active = selected === stage.key
        return (
          <button
            key={stage.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? '' : stage.key)}
            className={cn(
              'border-b-2 border-l border-border/50 p-4 text-left transition first:border-l-0 hover:bg-muted/40',
              active ? 'border-b-[#C20C0C] bg-red-50/60' : 'border-b-transparent',
            )}
          >
            <p className={cn('flex items-center gap-2 text-sm', active ? 'font-semibold text-[#C20C0C]' : 'text-muted-foreground')}>
              <span
                className={cn(
                  'grid size-5 place-items-center rounded-full border text-[10px] font-bold',
                  active ? 'border-[#C20C0C] bg-[#C20C0C] text-white' : 'border-border',
                )}
              >
                {index + 1}
              </span>
              {stage.label}
            </p>
            <p className="mt-2 text-3xl font-bold">{stage.count}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {stage.overdue > 0 && `${stage.overdue} overdue · `}KES {formatCompactAmount(stage.amount)}
            </p>
          </button>
        )
      })}
    </div>
  )
}
