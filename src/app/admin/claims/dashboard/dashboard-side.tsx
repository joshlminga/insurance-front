import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { DashboardAttention } from '@/utils/claims'
import { AlertTriangle, FileText, Mail, ShieldCheck, UserX, type LucideIcon } from 'lucide-react'

const ATTENTION_ICON: Record<string, LucideIcon> = {
  past_sla: AlertTriangle,
  document_requests: FileText,
  insurer_email_missing: Mail,
  registration_hold: ShieldCheck,
  unassigned: UserX,
}

/**
 * "Needs attention" card. Each row has a button (Review, Remind, Fix...).
 * The page decides what the button does, we only report which item was clicked.
 */
export function DashboardAttentionList({
  items,
  onAction,
}: {
  items: DashboardAttention[] | null
  onAction: (item: DashboardAttention) => void
}) {
  return (
    <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm md:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xl font-bold">
            Needs <span className="text-[#C20C0C]">attention</span>
          </h3>
          <p className="text-sm text-muted-foreground">Sorted by urgency.</p>
        </div>
        {items && items.length > 0 && (
          <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-[#C20C0C]">
            {items.length}
          </span>
        )}
      </div>

      <div className="mt-4 divide-y divide-border/50">
        {!items && [0, 1, 2].map((index) => <Skeleton key={index} className="my-3 h-10 w-full" />)}

        {items?.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing needs attention. Nice work.</p>
        )}

        {items?.map((item) => {
          const Icon = ATTENTION_ICON[item.key] ?? AlertTriangle
          return (
            <div key={item.key} className="flex items-center gap-3 py-3">
              <span
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-lg',
                  item.severity === 'critical' ? 'bg-[#C20C0C] text-white' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.title}</p>
                <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => onAction(item)}
                className="shrink-0 text-sm font-semibold text-[#C20C0C] hover:underline"
              >
                {item.actionLabel}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

const SLICE_COLORS = ['#B91C1C', '#0d1220', '#6b7280', '#d1d5db']

/**
 * "By loss type" donut. Drawn with SVG circles, no chart library.
 * Each slice is a circle outline where stroke-dasharray decides how much of the ring is painted
 * and stroke-dashoffset where it starts.
 */
export function DashboardLossDonut({ slices }: { slices: { label: string; count: number }[] | null }) {
  const total = slices?.reduce((sum, slice) => sum + slice.count, 0) ?? 0
  const radius = 40
  const circumference = 2 * Math.PI * radius

  // For each slice: how long its arc is, and where it starts (= the total length of the slices before it).
  const arcs = (slices ?? []).map((slice, index, all) => ({
    ...slice,
    length: total > 0 ? (slice.count / total) * circumference : 0,
    start: total > 0
      ? all.slice(0, index).reduce((sum, previous) => sum + (previous.count / total) * circumference, 0)
      : 0,
  }))

  return (
    <section className="rounded-2xl border border-border/50 bg-card p-5 shadow-sm md:p-6">
      <h3 className="text-xl font-bold">
        By loss <span className="text-[#C20C0C]">type</span>
      </h3>
      <p className="text-sm text-muted-foreground">Open claims.</p>

      {!slices ? (
        <Skeleton className="mt-4 h-32 w-full" />
      ) : total === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No open claims yet.</p>
      ) : (
        <div className="mt-4 flex items-center gap-6">
          <div className="relative size-36 shrink-0">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label="Open claims by loss type">
              {arcs.map((arc, index) => (
                <circle
                  key={arc.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={SLICE_COLORS[index % SLICE_COLORS.length]}
                  strokeWidth="14"
                  strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                  strokeDashoffset={-arc.start}
                />
              ))}
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-2xl font-bold leading-none">{total}</p>
                <p className="text-[10px] text-muted-foreground">claims</p>
              </div>
            </div>
          </div>

          <ul className="min-w-0 flex-1 space-y-2 text-sm">
            {slices.map((slice, index) => (
              <li key={slice.label} className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: SLICE_COLORS[index % SLICE_COLORS.length] }}
                />
                <span className="min-w-0 flex-1 truncate">{slice.label}</span>
                <span className="font-semibold">{slice.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
