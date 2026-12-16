import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { BypassOrgLocationPicker, EmptyState } from '@/components/shared'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  nextStatusLabel,
  normalizeClaimDetail,
  type EmailPreview,
} from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { Building2, FileText } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CLAIMS_ORG_STORAGE_KEY } from '../claims-org'
import { ClaimSurface, claimsPageClass } from '../claim-ui'
import { ClaimActions } from './claim-actions'
import { ClaimDetailsCard } from './claim-details-card'
import { Bs360ExternalDocuments } from './bs360-external-documents'
import { ClaimDocuments } from './claim-documents'
import { ClaimEmail } from './claim-email'
import { ClaimHero } from './claim-hero'
import { ClaimKpis } from './claim-kpis'
import { ClaimTimeline } from './claim-timeline'
import { EmailLogCard } from './email-log-card'

/**
 * One claim. useParams reads :uuid from the address bar
 * (same idea as a route parameter in Laravel).
 * Email logs come from the claim detail payload (no separate GET emails route).
 */
export function ClaimsDetailPage() {
  const { uuid = '' } = useParams()
  const [emailHint, setEmailHint] = useState<string | null>(null)
  /** Status update email returned by the last status change. `key` changes each time so the composer re-applies it. */
  const [statusEmail, setStatusEmail] = useState<{ key: number; preview: EmailPreview } | null>(null)
  /** True after the first load shows this claim is handled by BrokerSuite360. */
  const [pollBrokerSuite, setPollBrokerSuite] = useState(false)
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(CLAIMS_ORG_STORAGE_KEY)

  const claimQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.claim(uuid),
    queryKey: ['claims/detail', uuid, selectedLocationId || null],
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    queryOptions: {
      enabled: canFetch && Boolean(uuid),
      // 120s poll only after we know this is a BrokerSuite360 claim. Hidden tabs do not poll.
      refetchInterval: pollBrokerSuite ? 120_000 : false,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: true,
    },
  })

  const claim = useMemo(() => normalizeClaimDetail(claimQuery.data), [claimQuery.data])

  useEffect(() => {
    setPollBrokerSuite(claim?.handled_by === 'brokersuite360')
  }, [claim?.handled_by])

  const refresh = () => { void claimQuery.refetch() }

  return (
    <div className={claimsPageClass}>
      {/* Breadcrumb row, same pattern as the other claims screens. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link to={EROUTES.DASHBOARD} className="hover:underline">Home</Link>
          {' / '}
          <Link to={EROUTES.CLAIMS} className="hover:underline">Claims</Link>
          {' / '}
          <span className="font-semibold text-foreground">{claim?.claim_number || 'Claim'}</span>
        </nav>
        <Link to={EROUTES.CLAIMS_LIST} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full')}>
          <FileText className="size-3.5" />
          All claims
        </Link>
      </div>

      {isBypass ? (
        <ClaimSurface padding="sm">
          <BypassOrgLocationPicker
            value={selectedLocationId}
            onChange={setLocationId}
            allowedLocationIds={allowedLocationIds}
            hint="Claim actions are scoped to the selected organization location."
          />
        </ClaimSurface>
      ) : null}

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above before opening this claim."
        />
      ) : (
        <>
          {claimQuery.isPending && <p className="text-sm text-muted-foreground">Loading claim…</p>}
          {claimQuery.isError && (
            <p className="text-sm text-red-600">{extractErrorMessage(claimQuery.error)}</p>
          )}

          {claim && (
            <>
              <ClaimHero
                claim={claim}
                actions={claim.handled_by === 'brokersuite360' ? (
                  <p className="max-w-xs text-right text-xs text-white/70">
                    Status and acknowledgement are owned by BrokerSuite360.
                    {claim.external_claim_number ? ` External: ${claim.external_claim_number}` : ''}
                  </p>
                ) : (
                  <ClaimActions
                    claim={claim}
                    orgContextHeaders={orgContextHeaders}
                    onChanged={refresh}
                    onEmailPreview={(preview) => setStatusEmail({ key: Date.now(), preview })}
                  />
                )}
              />

              <ClaimKpis claim={claim} />

              {/* Row 1: details, documents, audit trail */}
              <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_1.35fr_0.9fr]">
                <ClaimDetailsCard claim={claim} />
                {claim.handled_by === 'brokersuite360' ? (
                  <Bs360ExternalDocuments
                    claim={claim}
                    orgContextHeaders={orgContextHeaders}
                    onChanged={refresh}
                  />
                ) : (
                  <ClaimDocuments
                    claim={claim}
                    orgContextHeaders={orgContextHeaders}
                    onChanged={refresh}
                    onRequested={() => setEmailHint('document_request')}
                  />
                )}
                <ClaimTimeline
                  history={claim.history}
                  nextStatusLabel={claim.handled_by === 'brokersuite360'
                    ? null
                    : nextStatusLabel(claim.status, claim.allowedNextStatuses)}
                  brokersuiteHistory={claim.handled_by === 'brokersuite360'
                    ? (claim.externalStatus?.history ?? [])
                    : null}
                />
              </div>

              {/* Row 2: write an email, and the log of what was sent */}
              {claim.handled_by === 'brokersuite360' ? null : (
                <div className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
                  <ClaimEmail
                    claim={claim}
                    preferredTemplate={emailHint}
                    statusEmail={statusEmail}
                    orgContextHeaders={orgContextHeaders}
                    onSent={refresh}
                  />
                  <EmailLogCard
                    logs={claim.emails}
                    insurerEmailMissing={!claim.insurerClaimsEmail}
                    insurerName={claim.insurerName}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
