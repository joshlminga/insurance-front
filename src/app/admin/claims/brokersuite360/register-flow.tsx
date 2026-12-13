import { UseApiQuery } from '@/hooks/hooks'
import { useActionWaitHold } from '@/hooks/use-action-wait-hold'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import { CLAIMS_API, formatDayMonthYear } from '@/utils/claims'
import { extractErrorMessage } from '@/utils/helpers'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClaimSurface } from '../claim-ui'
import { Bs360SearchHero } from './bs360-search-hero'

type BsVehicle = {
  riskId: number
  registrationNo: string
  make: string | null
  model: string | null
  insuredName: string | null
  clientEmail: string | null
  canRegister: boolean
  coverFrom: string | null
  coverTo: string | null
  underwriter: string | null
  policyNumber: string | null
  claimTypes: { id: number; name: string; turnaroundDays: number | null }[]
}

/**
 * Step 1: policy + plate → BrokerSuite360 search results.
 * Step 2 (later): Acensure lookup by National ID / passport / KRAPIN / plate, then register.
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
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const [, setSearchParams] = useSearchParams()

  const [policyDraft, setPolicyDraft] = useState(initialPolicy ?? '')
  const [plateDraft, setPlateDraft] = useState(initialPlate ?? '')
  const [submittedPolicy, setSubmittedPolicy] = useState('')
  const [submittedPlate, setSubmittedPlate] = useState('')
  const [selectedRiskId, setSelectedRiskId] = useState<number | null>(null)

  const autoSearchRan = useRef(false)

  const runSearch = useCallback((policy: string, plate: string) => {
    const policyClean = policy.trim()
    const plateClean = plate.trim()
    if (policyClean.length < 2 || plateClean.length < 2) {
      return
    }
    setSelectedRiskId(null)
    setSubmittedPolicy((current) => (current === policyClean ? current : policyClean))
    setSubmittedPlate((current) => (current === plateClean ? current : plateClean))
    const params = new URLSearchParams({ policy: policyClean, plate: plateClean })
    setSearchParams(params, { replace: true })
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
  const isSearching = Boolean(submittedPolicy) && searchBs.isFetching

  useActionWaitHold('claims-bs360-search', isSearching, {
    detail: 'Searching BrokerSuite360.',
  })

  const vehicleCount = vehicles.length
  const canRegisterCount = vehicles.filter((row) => row.canRegister).length

  useEffect(() => {
    if (!searchBs.isFetched || searchBs.isFetching || !submittedPolicy) {
      return
    }
    // #region agent log
    fetch('http://127.0.0.1:7410/ingest/d44f0587-d252-4b9d-983a-196162e430ad', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '50a950' },
      body: JSON.stringify({
        sessionId: '50a950',
        runId: 'post-fix',
        hypothesisId: 'F',
        location: 'register-flow.tsx:bs360-only',
        message: 'step1 BS360 search settled',
        data: {
          isError: searchBs.isError,
          vehicleCount,
          canRegister: canRegisterCount,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {})
    // #endregion
  }, [searchBs.isFetched, searchBs.isFetching, searchBs.isError, submittedPolicy, vehicleCount, canRegisterCount])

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
                  onClick={() => setSelectedRiskId(row.riskId)}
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
        </div>
      ) : null}

      {selected ? (
        <ClaimSurface rounded="3xl" padding="lg" className="space-y-2">
          <p className="text-sm font-semibold">Selected BrokerSuite360 vehicle</p>
          <p className="text-sm text-muted-foreground">
            {selected.insuredName ?? 'Insured'} · {selected.policyNumber ?? submittedPolicy} · {selected.registrationNo}
          </p>
          {selected.canRegister ? (
            <p className="text-sm text-emerald-800">
              Step 1 succeeded. Next: search Acensure by National ID, passport, KRAPIN, or plate, then register.
            </p>
          ) : (
            <p className="text-sm text-amber-800">BrokerSuite360 reports this risk is not ready for claims.</p>
          )}
        </ClaimSurface>
      ) : null}
    </div>
  )
}

function normalizeVehicles(body: SubmitResponse | undefined): BsVehicle[] {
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
          .filter((type): type is BsVehicle['claimTypes'][number] => type != null && type.id > 0),
      } satisfies BsVehicle
    })
    .filter((row): row is BsVehicle => row != null && row.riskId > 0)
}