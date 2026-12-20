import { useBypassOrgLocation } from '@/auth/use-bypass-org-location'
import { BypassOrgLocationPicker, EmptyState, PageHeader } from '@/components/shared'
import { Building2 } from 'lucide-react'
import { FINANCE_ORG_STORAGE_KEY } from '../finance-settings'
import { SettingsFinanceHandler } from './settings-finance-handler'

/**
 * Finance settings, scoped to one organization location: who handles Finance and the
 * Acentria Finance connection. Allocation rules stay under Finance / Parameters.
 */
export default function FinanceSettingsPage() {
  const {
    isBypass,
    selectedLocationId,
    setLocationId,
    orgContextHeaders,
    canFetch,
    allowedLocationIds,
  } = useBypassOrgLocation(FINANCE_ORG_STORAGE_KEY)

  return (
    <div className="space-y-4 p-2">
      <title>Finance settings - Admin</title>
      <PageHeader title="Finance Settings" />

      {isBypass ? (
        <div className="rounded-2xl border border-border/60 bg-background p-4">
          <BypassOrgLocationPicker
            value={selectedLocationId}
            onChange={setLocationId}
            allowedLocationIds={allowedLocationIds}
            hint="Finance settings are scoped to the selected organization location."
          />
        </div>
      ) : null}

      {!canFetch ? (
        <EmptyState
          icon={Building2}
          title="Select an organization location"
          description="Choose an organization above before editing Finance settings."
        />
      ) : (
        <SettingsFinanceHandler
          orgContextHeaders={orgContextHeaders}
          selectedLocationId={selectedLocationId}
        />
      )}
    </div>
  )
}
