import { Button } from '@/components/ui/button'
import { hitVehicle, type PolicySearchHit } from '@/utils/claims'
import { Mail } from 'lucide-react'
import type { ReactNode } from 'react'
import { ClaimSurface } from '../claim-ui'

/** One label and value line in the card. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold break-words">{children}</dd>
    </div>
  )
}

type ClientCardProps = {
  hit: PolicySearchHit
  /** The term currently searched, so we do not offer to search the same email again. */
  query: string | null
  onSearchEmail: (email: string) => void
  /** BrokerSuite360 search is policy + plate, so hide the Acensure email shortcut there. */
  allowEmailSearch?: boolean
}

/** Right-hand card: who the client is, what vehicle, and how much history they have. */
export function ClientCard({ hit, query, onSearchEmail, allowEmailSearch = true }: ClientCardProps) {
  const vehicle = hitVehicle(hit)
  const makeModel = [vehicle?.make, vehicle?.model].filter(Boolean).join(' ')
  const alreadySearchedByEmail = Boolean(hit.insuredEmail && query?.toLowerCase() === hit.insuredEmail.toLowerCase())

  return (
    <ClaimSurface className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Client &amp; vehicle</p>
        <p className="mt-2 text-lg font-bold">{hit.insuredName ?? '—'}</p>
        {hit.insuredEmail && <p className="break-all text-sm text-muted-foreground">{hit.insuredEmail}</p>}
      </div>

      <dl>
        <Row label="Registration">{hit.registration ?? '—'}</Row>
        <Row label="Make / model">{makeModel || '—'}</Row>
        <Row label="Year">{hit.vehicleYear ?? '—'}</Row>
        <Row label="Policies on record">{hit.policiesOnRecord}</Row>
        <Row label="Past claims">
          {hit.claims.total === 0
            ? 'None'
            : `${hit.claims.total}${hit.claims.lastStatusLabel ? ` · ${hit.claims.lastStatusLabel}` : ''}`}
        </Row>
      </dl>

      {allowEmailSearch && hit.insuredEmail && !alreadySearchedByEmail && (
        <Button
          type="button"
          variant="outline"
          className="w-full rounded-xl"
          onClick={() => onSearchEmail(hit.insuredEmail!)}
        >
          <Mail className="size-4" />
          Search by client email instead
        </Button>
      )}
    </ClaimSurface>
  )
}
