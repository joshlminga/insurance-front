import { Button } from '@/components/ui/button'
import { UseApiQuery } from '@/hooks/hooks'
import { useActionWaitHold } from '@/hooks/use-action-wait-hold'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  formatClaimDisplayDate,
  formatDayMonthYear,
  normalizePolicyClaims,
  type PolicySearchHit,
  type RegisteredClaim,
} from '@/utils/claims'
import { claimsDetailPath } from '@/utils/enums'
import { extractErrorMessage } from '@/utils/helpers'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClaimSurface } from '../claim-ui'
import { RegisteredView } from '../new/registered-view'
import { ClientCard } from '../search/client-card'
import { CoverTimeline } from '../search/cover-timeline'
import { OneActiveNote } from '../search/one-active-note'
import { OtherPolicies } from '../search/other-policies'
import { PolicyCard } from '../search/policy-card'
import { Bs360LogClaimForm } from './bs360-log-claim-form'
import { Bs360SearchHero } from './bs360-search-hero'
import {
  policyHitFromBs360Vehicle,
  type Bs360Vehicle,
} from './bs360-register-schema'

type FlowStep = 'search' | 'summary' | 'register' | 'done'

/**
 * BrokerSuite360 register:
 * Step 1 — policy + plate search, pick a vehicle.
 * Summary — dashboard-style cover card built from the BrokerSuite360 hit.
 * Step 2 — Log new claim form, prefilled from the search hit.
 */
export function BrokerSuite360RegisterFlow({
  orgContextHeaders,
  selectedLocationId,
  initialPolicy = null,
  initialPlate = null,
}: {
  orgContextHeaders?: Record<string, string>
  selectedLocationId: string
  initialPolicy?: string | null
  initialPlate?: string | null
  canViewCertificate?: boolean
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const [, setSearchParams] = useSearchParams()

  const [flowStep, setFlowStep] = useState<FlowStep>('search')
  const [policyDraft, setPolicyDraft] = useState(initialPolicy ?? '')
  const [plateDraft, setPlateDraft] = useState(initialPlate ?? '')
  const [submittedPolicy, setSubmittedPolicy] = useState('')
  const [submittedPlate, setSubmittedPlate] = useState('')
  const [selectedRiskId, setSelectedRiskId] = useState<number | null>(null)
  const [summaryHits, setSummaryHits] = useState<PolicySearchHit[]>([])
  const [created, setCreated] = useState<RegisteredClaim | null>(null)

  const autoSearchRan = useRef(false)

  const runSearch = useCallback((policy: string, plate: string) => {
    const policyClean = policy.trim()
    const plateClean = plate.trim()
    if (policyClean.length < 2 || plateClean.length < 2) {
      return
    }
    setFlowStep('search')
    setCreated(null)
    setSummaryHits([])
    setSelectedRiskId(null)
    setSubmittedPolicy((current) => (current === policyClean ? current : policyClean))
    setSubmittedPlate((current) => (current === plateClean ? current : plateClean))
    const params = new URLSearchParams({ policy: policyClean, plate: plateClean })
    const currentParams = new URLSearchParams(window.location.search)
    const urlAlreadyMatches = currentParams.get('policy') === policyClean && currentParams.get('plate') === plateClean
    // setSearchParams always mints a new location key. Layout remounts the page on that key,
    // which resets this effect and calls runSearch again. Skip the write when the URL already matches.
    if (!urlAlreadyMatches) {
      setSearchParams(params, { replace: true })
    }
  }, [setSearchParams])

  const searchBs = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.bs360Search,
    queryKey: [CLAIMS_API.bs360Search, submittedPolicy, submittedPlate, selectedLocationId],
    params: {
      policy_number: submittedPolicy || undefined,
      q: submittedPlate || undefined,
    },
    config: orgConfig,
    queryOptions: {
      enabled: Boolean(submittedPolicy) && Boolean(submittedPlate),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    },
  })

  const vehicles = useMemo(() => normalizeVehicles(searchBs.data), [searchBs.data])
  const isSearching = Boolean(submittedPolicy) && searchBs.isFetching && flowStep === 'search'

  // After a successful vehicle search, also list this policy's existing BrokerSuite360 claims.
  const policyClaimsQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.bs360Claims,
    queryKey: [CLAIMS_API.bs360Claims, submittedPolicy, selectedLocationId],
    params: {
      policy_number: submittedPolicy || undefined,
      per_page: 25,
      page: 1,
    },
    config: orgConfig,
    queryOptions: {
      enabled: Boolean(submittedPolicy) && searchBs.isSuccess && flowStep === 'search',
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  })
  const policyClaims = useMemo(() => normalizePolicyClaims(policyClaimsQuery.data), [policyClaimsQuery.data])

  useActionWaitHold('claims-bs360-search', isSearching, {
    detail: 'Searching BrokerSuite360.',
  })

  useEffect(() => {
    if (autoSearchRan.current) {
      return
    }
    const policy = initialPolicy?.trim() ?? ''
    const plate = initialPlate?.trim() ?? ''
    if (policy.length >= 2 && plate.length >= 2) {
      autoSearchRan.current = true
      setPolicyDraft(policy)
      setPlateDraft(plate)
      runSearch(policy, plate)
    }
  }, [initialPolicy, initialPlate, runSearch])

  const selected = vehicles.find((row) => row.riskId === selectedRiskId) ?? null

  const openVehicleSummary = (row: Bs360Vehicle) => {
    const hit = policyHitFromBs360Vehicle(row, submittedPolicy)
    setSelectedRiskId(row.riskId)
    setSummaryHits([hit])
    setFlowStep('summary')
  }

  const primary = summaryHits[0] ?? null
  const others = summaryHits.filter((hit) => hit !== primary)
  const summaryHit = primary
    ? { ...primary, canRegister: primary.canRegister && Boolean(selected?.canRegister) }
    : null

  if (flowStep === 'done' && created) {
    return (
      <RegisteredView
        claim={created}
        onRegisterAnother={() => {
          setCreated(null)
          setSummaryHits([])
          setSelectedRiskId(null)
          setFlowStep('search')
          runSearch(submittedPolicy, submittedPlate)
        }}
      />
    )
  }

  if (flowStep === 'register' && selected) {
    return (
      <Bs360LogClaimForm
        vehicle={selected}
        policyNumber={submittedPolicy}
        orgContextHeaders={orgContextHeaders}
        onBack={() => {
          setFlowStep('summary')
        }}
        onCreated={(claim) => {
          setCreated(claim)
          setFlowStep('done')
        }}
      />
    )
  }

  if (flowStep === 'summary' && selected && summaryHit) {
    return (
      <div className="flex flex-col gap-5">
        <Bs360SearchHero
          policy={policyDraft}
          plate={plateDraft}
          onPolicyChange={setPolicyDraft}
          onPlateChange={setPlateDraft}
          isSearching={isSearching}
          onSearch={() => runSearch(policyDraft, plateDraft)}
        />

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => {
              setFlowStep('search')
              setSummaryHits([])
              setSelectedRiskId(null)
            }}
          >
            Back to results
          </Button>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <PolicyCard
              hit={summaryHit}
              canViewCertificate={false}
              isDownloading={false}
              onDownloadCertificate={() => undefined}
              onRegister={() => {
                if (!selected.canRegister || !summaryHit.canRegister) {
                  return
                }
                setFlowStep('register')
              }}
            />
            <OneActiveNote />
          </div>
          <ClientCard
            hit={summaryHit}
            query={selected.registrationNo}
            onSearchEmail={() => undefined}
            allowEmailSearch={false}
          />
        </div>

        {others.length > 0 ? (
          <>
            <CoverTimeline hits={summaryHits} />
            <OtherPolicies hits={others} />
          </>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Bs360SearchHero
        policy={policyDraft}
        plate={plateDraft}
        onPolicyChange={setPolicyDraft}
        onPlateChange={setPlateDraft}
        isSearching={isSearching}
        onSearch={() => runSearch(policyDraft, plateDraft)}
      />

      {submittedPolicy && searchBs.isError ? (
        <ClaimSurface padding="sm">
          <p className="text-sm text-red-600">{extractErrorMessage(searchBs.error)}</p>
        </ClaimSurface>
      ) : null}

      {isSearching ? (
        <ClaimSurface padding="sm">
          <p className="text-sm text-muted-foreground">Please wait — searching BrokerSuite360…</p>
        </ClaimSurface>
      ) : null}

      {submittedPolicy && !searchBs.isFetching && !searchBs.isError ? (
        <div className="space-y-3 px-1">
          <h3 className="text-lg font-bold">
            Search results
            <span className="ml-2 text-sm font-normal text-muted-foreground">({vehicles.length})</span>
          </h3>
          {vehicles.length === 0 ? (
            <ClaimSurface padding="sm">
              <p className="text-sm text-muted-foreground">
                BrokerSuite360 returned no vehicles for that policy and plate.
              </p>
            </ClaimSurface>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((row) => (
                <button
                  key={row.riskId}
                  type="button"
                  onClick={() => openVehicleSummary(row)}
                  className="h-full w-full text-left"
                >
                  <ClaimSurface
                    padding="md"
                    className={cn(
                      'h-full transition-colors hover:border-[#C20C0C]/50',
                      selectedRiskId === row.riskId ? 'border-[#C20C0C] ring-1 ring-[#C20C0C]/40' : '',
                    )}
                  >
                    <p className="text-sm font-bold tracking-tight">{row.policyNumber ?? submittedPolicy}</p>
                    <span className="mt-2 inline-block rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-950">
                      {row.registrationNo}
                    </span>
                    <p className="mt-2 text-sm text-foreground">{row.insuredName ?? 'Insured'}</p>
                    {(row.make || row.model) ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[row.make, row.model].filter(Boolean).join(' ')}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      Cover: {formatDayMonthYear(row.coverFrom)} – {formatDayMonthYear(row.coverTo)}
                    </p>
                    {row.underwriter ? (
                      <p className="mt-1 text-xs text-muted-foreground">{row.underwriter}</p>
                    ) : null}
                    {row.canRegister ? (
                      <p className="mt-2 text-xs font-semibold text-emerald-700">Ready to register</p>
                    ) : (
                      <p className="mt-2 text-xs font-semibold text-amber-800">Not ready for claims</p>
                    )}
                  </ClaimSurface>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <h3 className="text-lg font-bold">
              Claims on this policy
              <span className="ml-2 text-sm font-normal text-muted-foreground">({policyClaims.length})</span>
            </h3>
            {policyClaimsQuery.isFetching ? (
              <ClaimSurface padding="sm">
                <p className="text-sm text-muted-foreground">Loading claims for this policy…</p>
              </ClaimSurface>
            ) : null}
            {policyClaimsQuery.isError ? (
              <ClaimSurface padding="sm">
                <p className="text-sm text-red-600">{extractErrorMessage(policyClaimsQuery.error)}</p>
              </ClaimSurface>
            ) : null}
            {!policyClaimsQuery.isFetching && !policyClaimsQuery.isError && policyClaims.length === 0 ? (
              <ClaimSurface padding="sm">
                <p className="text-sm text-muted-foreground">
                  BrokerSuite360 has no claims on this policy yet. Click a vehicle to register one.
                </p>
              </ClaimSurface>
            ) : null}
            {policyClaims.length > 0 ? (
              <div className="grid gap-3">
                {policyClaims.map((row) => {
                  const body = (
                    <ClaimSurface padding="md" className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold">{row.claimNo}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[row.claimType, row.statusLabel].filter(Boolean).join(' · ') || 'Claim'}
                        </p>
                        {row.waitingOnLabel ? (
                          <p className="mt-1 text-xs text-muted-foreground">Waiting on {row.waitingOnLabel}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-muted-foreground">
                          Received {row.receivedAt ? formatClaimDisplayDate(row.receivedAt) : '—'}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-muted-foreground">
                        {row.canOpen && row.uuid ? 'Open claim' : 'Saved only in BrokerSuite360'}
                      </p>
                    </ClaimSurface>
                  )

                  // Local Acensure rows can be opened. Upstream-only claims stay visible at a glance.
                  if (row.canOpen && row.uuid) {
                    return (
                      <Link key={row.claimNo} to={claimsDetailPath(row.uuid)} className="block">
                        {body}
                      </Link>
                    )
                  }

                  return <div key={row.claimNo}>{body}</div>
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function normalizeVehicles(body: SubmitResponse | undefined): Bs360Vehicle[] {
  const data = body?.data
  const root = data && typeof data === 'object' ? (data as Record<string, unknown>) : null
  const list = Array.isArray(root?.vehicles) ? root.vehicles : []
  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const row = item as Record<string, unknown>
      const policy = row.policy && typeof row.policy === 'object' ? (row.policy as Record<string, unknown>) : null
      const underwriter = row.underwriter && typeof row.underwriter === 'object'
        ? (row.underwriter as Record<string, unknown>)
        : null
      const types = Array.isArray(row.claim_types) ? row.claim_types : []
      const documents = Array.isArray(row.documents) ? row.documents : []
      return {
        riskId: Number(row.risk_id ?? 0),
        registrationNo: String(row.registration_no ?? ''),
        make: row.make != null ? String(row.make) : null,
        model: row.model != null ? String(row.model) : null,
        insuredName: row.insured_name != null ? String(row.insured_name) : null,
        clientEmail: row.client_email != null ? String(row.client_email) : null,
        canRegister: row.can_register_claim === true,
        coverFrom: policy?.cover_from != null ? String(policy.cover_from) : null,
        coverTo: policy?.cover_to != null ? String(policy.cover_to) : null,
        underwriter: underwriter?.name != null ? String(underwriter.name) : null,
        policyNumber: policy?.policy_number != null ? String(policy.policy_number) : null,
        manufactureYear: row.manufacture_year != null ? Number(row.manufacture_year) : null,
        sumInsured: row.sum_insured != null ? Number(row.sum_insured) : null,
        className: row.class_name != null ? String(row.class_name) : null,
        coverStatus: policy?.status != null ? String(policy.status) : null,
        claimTypes: types
          .map((type) => {
            if (!type || typeof type !== 'object') return null
            const t = type as Record<string, unknown>
            return {
              id: Number(t.id ?? 0),
              name: String(t.name ?? ''),
              turnaroundDays: t.turnaround_days != null ? Number(t.turnaround_days) : null,
            }
          })
          .filter((type): type is Bs360Vehicle['claimTypes'][number] => type != null && type.id > 0),
        documents: documents
          .map((item) => {
            if (!item || typeof item !== 'object') return null
            const document = item as Record<string, unknown>
            const id = Number(document.id ?? 0)
            if (id <= 0) return null
            return {
              id,
              title: String(document.title ?? `Document #${id}`),
              preselected: document.preselected === true,
            }
          })
          .filter((document): document is Bs360Vehicle['documents'][number] => document != null),
      } satisfies Bs360Vehicle
    })
    .filter((row): row is Bs360Vehicle => row != null && row.riskId > 0)
}
