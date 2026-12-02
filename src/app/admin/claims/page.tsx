import { MODULES } from '@/auth/module-keys'
import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { useCan } from '@/auth/useCan'
import { BypassOrgLocationPicker, EmptyState, PageHeader } from '@/components/shared'
import { buttonVariants } from '@/components/ui/button'
import { Button } from '@/dev/core'
import { UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizePolicy,
  normalizePolicyHit,
  readPaginated,
  summarizeSearchHits,
  type PolicySearchHit,
} from '@/utils/claims'
import { EROUTES, claimsDetailPath } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { useMotorDocumentDownload } from '@/utils/motor-document-download'
import { Building2, LayoutDashboard, List } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClaimSurface, claimsPageClass } from './claim-ui'
import { CLAIMS_ORG_STORAGE_KEY } from './claims-org'
import { rememberSearch } from './dashboard/recent-searches'
import { ClaimRegisterForm } from './new/register-form'
import { ClientCard } from './search/client-card'
import { CoverTimeline } from './search/cover-timeline'
import { OneActiveNote } from './search/one-active-note'
import { OtherPolicies } from './search/other-policies'
import { PolicyCard } from './search/policy-card'
import { ResultsHero } from './search/results-hero'

type Step = 'search' | 'form' | 'done'

/**
 * Claims > Motor search: find an issued cover (email, policy number, registration), review it,
 * then register a claim. Super admins must pick an organization before Search runs.
 * The searched term lives in the URL (?term=...), so results survive a refresh and can be shared.
 */
export function ClaimsMotorPage() {
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(CLAIMS_ORG_STORAGE_KEY)
  const { canModuleAction } = useCan()
  const canViewCertificate = canModuleAction(MODULES.DMVIC_CERTIFICATE, 'read')

  const [step, setStep] = useState<Step>('search')
  const [certificateId, setCertificateId] = useState<string | null>(null)
  const [registrationHint, setRegistrationHint] = useState<string | null>(null)
  const [created, setCreated] = useState<{ claimNumber: string; uuid: string | null } | null>(null)

  // The search term is read from the address bar: /claims/register?term=KDP936S
  // (the dashboard search box sends the clerk here the same way).
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('term')?.trim() || null

  const search = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.policies,
    queryKey: ['claims/policies', query, selectedLocationId || null],
    params: {
      search_by: 'any',
      term: query ?? undefined,
    },
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    queryOptions: { enabled: canFetch && Boolean(query) },
  })

  const policyQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.policy(certificateId ?? '0'),
    queryKey: ['claims/policy', certificateId, registrationHint, selectedLocationId || null],
    params: {
      registration: registrationHint || undefined,
    },
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    queryOptions: { enabled: canFetch && step === 'form' && Boolean(certificateId) },
  })

  // Opens the certificate PDF in a popup (same download the Motor Certificates page uses).
  const certificateDownload = useMotorDocumentDownload((invoiceId) => `dmvic/motor/certificates/${invoiceId}`, 'Certificate')

  const hits = useMemo(
    () => readPaginated<unknown>(search.data, ['policies']).rows
      .map((row) => normalizePolicyHit(row))
      .filter((row): row is PolicySearchHit => row != null),
    [search.data],
  )
  const policy = policyQuery.data ? normalizePolicy(policyQuery.data) : null

  // The API lists the cover in force first. The main card shows it; the rest go under "Other policies".
  const primary = hits.find((hit) => hit.canRegister) ?? hits[0] ?? null
  const others = hits.filter((hit) => hit !== primary)
  const summary = summarizeSearchHits(hits)

  // Opens the claim start form for one cover.
  const openRegisterForm = (hit: PolicySearchHit) => {
    setCertificateId(hit.certificateId)
    setRegistrationHint(hit.registration)
    setStep('form')
  }

  const runSearch = (term: string) => {
    if (!canFetch) {
      return
    }

    // Always search_by=any: registration, policy number, or email in one box.
    rememberSearch(term)
    setSearchParams({ term })
    setStep('search')
  }

  const clearSearch = () => setSearchParams({})

  return (
    <div className={claimsPageClass}>
      {/* The register form (step 'form') brings its own hero and breadcrumb. */}
      {step === 'done' && (
        <PageHeader
          title="Log a motor claim"
          description="Review the cover, then register the claim."
          actions={[
            {
              icon: LayoutDashboard,
              label: 'Dashboard',
              variant: 'outline',
              href: EROUTES.CLAIMS,
            },
            {
              icon: List,
              label: 'View all claims',
              variant: 'outline',
              href: EROUTES.CLAIMS_LIST,
            },
          ]}
        />
      )}

      {isBypass ? (
        <ClaimSurface padding="sm">
          <BypassOrgLocationPicker
            value={selectedLocationId}
            onChange={setLocationId}
            allowedLocationIds={allowedLocationIds}
            hint="Search and registration are scoped to the selected organization location."
          />
        </ClaimSurface>
      ) : null}

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above before searching for a cover."
        />
      ) : (
        <>
          {step === 'done' && created && (
            <ClaimSurface rounded="3xl" padding="lg" className="text-center sm:text-left">
              <p className="text-sm text-muted-foreground">Claim registered</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
                {created.claimNumber}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
                {created.uuid && (
                  <Link className={buttonVariants()} to={claimsDetailPath(created.uuid)}>
                    Open claim
                  </Link>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCreated(null)
                    setCertificateId(null)
                    clearSearch()
                    setStep('search')
                  }}
                >
                  Register another
                </Button>
                <Link className={buttonVariants({ variant: 'outline' })} to={EROUTES.CLAIMS_LIST}>
                  View all claims
                </Link>
              </div>
            </ClaimSurface>
          )}

          {step === 'search' && (
            <>
              {/* key={query}: when the term changes from outside, the box starts again with the new term */}
              <ResultsHero
                key={query ?? ''}
                query={query}
                summary={summary}
                isFetching={search.isFetching}
                onSearch={runSearch}
                onClear={clearSearch}
              />

              {query && (
                <div className="flex flex-col gap-4">
                  {search.isError && (
                    <ClaimSurface padding="sm">
                      <p className="text-sm text-red-600">{extractErrorMessage(search.error)}</p>
                    </ClaimSurface>
                  )}
                  {search.isFetching && hits.length === 0 && !search.isError && (
                    <ClaimSurface padding="sm">
                      <p className="text-sm text-muted-foreground">Searching…</p>
                    </ClaimSurface>
                  )}
                  {!search.isFetching && !search.isError && hits.length === 0 && (
                    <ClaimSurface padding="sm">
                      <p className="text-sm text-muted-foreground">No issued cover matched that search.</p>
                    </ClaimSurface>
                  )}

                  {primary && (
                    <>
                      <div className="grid gap-4 lg:grid-cols-3">
                        <div className="flex flex-col gap-4 lg:col-span-2">
                          <PolicyCard
                            hit={primary}
                            canViewCertificate={canViewCertificate}
                            isDownloading={certificateDownload.isPending}
                            onDownloadCertificate={(invoiceId) => certificateDownload.mutate(invoiceId)}
                            onRegister={openRegisterForm}
                          />
                          <OneActiveNote />
                        </div>
                        <ClientCard hit={primary} query={query} onSearchEmail={runSearch} />
                      </div>

                      {others.length > 0 && (
                        <>
                          <CoverTimeline hits={hits} />
                          <OtherPolicies hits={others} />
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {step === 'form' && (
            <div className="flex flex-col gap-4">
              {policyQuery.isPending && (
                <p className="text-sm text-muted-foreground">Loading cover…</p>
              )}
              {policyQuery.isError && (
                <p className="text-sm text-red-600">{extractErrorMessage(policyQuery.error)}</p>
              )}
              {policy && (
                <ClaimRegisterForm
                  key={policy.certificateId}
                  policy={policy}
                  orgContextHeaders={orgContextHeaders}
                  onBack={() => setStep('search')}
                  onCreated={(result) => {
                    setCreated(result)
                    setStep('done')
                  }}
                />
              )}
              {!policyQuery.isPending && !policy && (
                <Button type="button" variant="outline" onClick={() => setStep('search')}>
                  Back to Search
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
