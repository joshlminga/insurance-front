import { Info } from 'lucide-react'

/** Explains why only one of several covers on a vehicle can take a claim. */
export function OneActiveNote() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
      <Info className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">One active policy at a time.</span>{' '}
        Only the cover in force today can take a claim. Renewals that have not started and covers that have ended are shown for reference.
      </p>
    </div>
  )
}
