import type { CoverState } from '@/utils/claims'

/** Words shown on the small status pills. */
export const COVER_STATE_LABEL: Record<CoverState, string> = {
  active: 'Active',
  upcoming: 'Upcoming',
  expired: 'Expired',
  overlaps: 'Overlaps',
  cancelled: 'Cancelled',
  inactive: 'Inactive',
}

/** Tailwind classes for the pill next to a policy. */
export const COVER_STATE_PILL: Record<CoverState, string> = {
  active: 'bg-red-50 text-[#C20C0C] ring-1 ring-red-200',
  upcoming: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  expired: 'bg-muted text-muted-foreground ring-1 ring-border',
  overlaps: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200',
  cancelled: 'bg-muted text-muted-foreground ring-1 ring-border',
  inactive: 'bg-muted text-muted-foreground ring-1 ring-border',
}

/** Tailwind classes for the bar on the cover timeline. */
export const COVER_STATE_BAR: Record<CoverState, string> = {
  active: 'bg-[#C20C0C] text-white',
  upcoming: 'bg-sky-500 text-white',
  expired: 'bg-slate-300 text-slate-700',
  overlaps: 'bg-amber-400 text-amber-950',
  cancelled: 'bg-slate-300 text-slate-700',
  inactive: 'bg-slate-300 text-slate-700',
}
