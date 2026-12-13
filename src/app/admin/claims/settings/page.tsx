import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { BypassOrgLocationPicker, EmptyState } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import { CLAIMS_API, normalizeSettingsInsurers, normalizeTemplates } from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { ArrowLeft, Building2, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClaimSurface, claimsPageClass } from '../claim-ui'
import { CLAIMS_ORG_STORAGE_KEY } from '../claims-org'
import { SettingsClaimHandler } from './settings-claim-handler'
import { SettingsDocumentRequirements } from './settings-document-requirements'
import { SettingsEmailTemplates } from './settings-email-templates'
import { SettingsHero, type SettingsTab } from './settings-hero'
import { SettingsInsurerEmail } from './settings-insurer-email'
import { SettingsInsurerList } from './settings-insurer-list'

/**
 * Claims settings: insurer inbox, the documents a claim expects, and email wording.
 * The insurer sidebar and hero stats come from GET claims/settings/insurers.
 */
export function ClaimsSettingsPage() {
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(CLAIMS_ORG_STORAGE_KEY)
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined

  const [tab, setTab] = useState<SettingsTab>('insurers')
  const [selectedInsurerId, setSelectedInsurerId] = useState('')

  const insurersQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.settingsInsurers,
    config: orgConfig,
    queryKey: [CLAIMS_API.settingsInsurers, selectedLocationId],
    queryOptions: { enabled: canFetch },
  })
  const templatesQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.templates,
    config: orgConfig,
    queryKey: [CLAIMS_API.templates, selectedLocationId],
    queryOptions: { enabled: canFetch },
  })

  const summary = normalizeSettingsInsurers(insurersQuery.data)
  const templates = normalizeTemplates(templatesQuery.data)
  const selectedInsurer = summary.insurers.find((insurer) => insurer.id === selectedInsurerId)
    ?? summary.insurers[0]
    ?? null
  const refreshInsurers = () => void insurersQuery.refetch()

  return (
    <div className={claimsPageClass}>
      <title>Claims settings - Admin</title>

      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1">
        <p className="text-sm text-muted-foreground">
          Dashboard / Claims / <span className="font-semibold text-foreground">Settings</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link to={EROUTES.CLAIMS}>
              <Search className="size-4" />
              Motor search
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to={EROUTES.CLAIMS_LIST}>
              <ArrowLeft className="size-4" />
              All claims
            </Link>
          </Button>
        </div>
      </div>

      {isBypass ? (
        <ClaimSurface padding="sm">
          <BypassOrgLocationPicker
            value={selectedLocationId}
            onChange={setLocationId}
            allowedLocationIds={allowedLocationIds}
            hint="Settings are scoped to the selected organization location."
          />
        </ClaimSurface>
      ) : null}

      <SettingsHero
        tab={tab}
        onTabChange={setTab}
        totals={canFetch ? summary.totals : null}
        requirementsCount={selectedInsurer?.requirementsCount ?? null}
        templatesCount={canFetch ? templates.length : null}
      />

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above before editing claims settings."
        />
      ) : tab === 'templates' ? (
        <SettingsEmailTemplates
          templates={templates}
          isLoading={templatesQuery.isLoading}
          orgContextHeaders={orgContextHeaders}
          onSaved={() => void templatesQuery.refetch()}
        />
      ) : tab === 'handler' ? (
        <SettingsClaimHandler
          orgContextHeaders={orgContextHeaders}
          selectedLocationId={selectedLocationId}
        />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <SettingsInsurerList
            mode={tab === 'insurers' ? 'email' : 'requirements'}
            insurers={summary.insurers}
            totals={summary.totals}
            isLoading={insurersQuery.isLoading}
            selectedId={selectedInsurer?.id ?? ''}
            onSelect={setSelectedInsurerId}
          />
          {tab === 'insurers' ? (
            <SettingsInsurerEmail
              insurer={selectedInsurer}
              orgContextHeaders={orgContextHeaders}
              onSaved={refreshInsurers}
            />
          ) : (
            <SettingsDocumentRequirements
              insurer={selectedInsurer}
              orgContextHeaders={orgContextHeaders}
              onChanged={refreshInsurers}
            />
          )}
        </div>
      )}
    </div>
  )
}
