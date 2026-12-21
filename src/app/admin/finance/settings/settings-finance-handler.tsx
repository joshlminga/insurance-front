import { Button } from '@/components/ui/button'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { Building2, CheckCircle2, Landmark, PlugZap } from 'lucide-react'
import { useState } from 'react'
import {
  buildFinanceHandlerPayload,
  describeMissingField,
  FINANCE_GROUPS,
  FINANCE_SETTINGS_API,
  normalizeFinanceHandlerSettings,
  type FinanceGroupDef,
  type FinanceGroupKey,
  type FinanceHandledBy,
  type FinanceHandlerPayload,
  type FinanceHandlerSettings,
  type FinanceProfile,
} from '../finance-settings'

/**
 * "Finance Handled By": keep Finance inside Acensure, or sync this location's invoices, receipts
 * and partners to its own Acentria Finance instance. Everything below the handler choice (URL, key,
 * posting codes, receipt codes, payment-method codes, bank details) is saved for this location only;
 * secrets are stored encrypted server-side.
 */
export function SettingsFinanceHandler({
  orgContextHeaders,
  selectedLocationId,
}: {
  orgContextHeaders?: Record<string, string>
  selectedLocationId: string
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined

  const query = UseApiQuery<SubmitResponse>({
    url: FINANCE_SETTINGS_API.handler,
    config: orgConfig,
    queryKey: [FINANCE_SETTINGS_API.handler, selectedLocationId],
  })

  const settings = normalizeFinanceHandlerSettings(query.data)
  const [handledBy, setHandledBy] = useState<FinanceHandledBy>(settings.handledBy)
  const [url, setUrl] = useState(settings.url)
  const [apiKey, setApiKey] = useState('')
  // Editable copy of every group value (posting, receipt, payment methods, bank details, tls).
  const [profile, setProfile] = useState<FinanceProfile>(settings.profile)
  const [loadedKey, setLoadedKey] = useState('')

  // Reload local form state when the API payload changes (location switch / save).
  const sourceKey = JSON.stringify([
    settings.handledBy,
    settings.url,
    settings.apiKeyPreview,
    settings.ready,
    settings.certPasswordConfigured,
    settings.profile,
  ])
  if (loadedKey !== sourceKey && !query.isLoading) {
    setLoadedKey(sourceKey)
    setHandledBy(settings.handledBy)
    setUrl(settings.url)
    setApiKey('')
    setProfile(settings.profile)
  }

  // Change one input: copy the profile and replace just that group field.
  const setProfileField = (group: FinanceGroupKey, field: string, value: string) => {
    setProfile((current) => ({ ...current, [group]: { ...current[group], [field]: value } }))
  }

  const save = UseApiMutation<SubmitResponse, FinanceHandlerPayload>({
    url: FINANCE_SETTINGS_API.handler,
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Finance handler saved')
        setApiKey('')
        void query.refetch()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const test = UseApiMutation<SubmitResponse, Record<string, never>>({
    url: FINANCE_SETTINGS_API.handlerTest,
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        const result = (response.data as { result?: string } | undefined)?.result
        if (result === 'ok') {
          ShowToast.success(response.message || 'Connection ok')
        } else {
          ShowToast.error(response.message || `Connection check: ${result ?? 'failed'}`)
        }
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  return (
    <div className="max-w-3xl space-y-6 rounded-3xl border border-border/60 bg-background p-6 shadow-sm">
      <div>
        <h3 className="text-lg font-bold">
          Finance <span className="text-[#C20C0C]">Handled By</span>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose whether this organization keeps Finance inside Acensure or syncs partners, invoices and receipts to Acentria Finance.
        </p>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading Finance settings…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <HandlerCard
              active={handledBy === 'acensure'}
              title="Acensure"
              hint="No Finance sync for this location"
              icon={Building2}
              onClick={() => setHandledBy('acensure')}
            />
            <HandlerCard
              active={handledBy === 'acentria_finance'}
              title="Acentria Finance"
              hint="Sync motor invoices and receipts to Finance"
              icon={Landmark}
              onClick={() => setHandledBy('acentria_finance')}
            />
          </div>

          {handledBy === 'acentria_finance' ? (
            <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
              <StatusBadge settings={settings} />

              {settings.source === 'env' ? (
                <div className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-xs text-sky-900">
                  <p className="font-semibold">FINANCE_USE_BACKEND=false</p>
                  <p className="mt-1">
                    The API is reading every Finance value from its .env file, so the values below are saved but ignored. Remove the
                    variable (or set it to true) to use them.
                  </p>
                </div>
              ) : null}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Finance URL
                </span>
                <input
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://finance.example.com/api"
                />

              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  API key
                </span>
                <input
                  type="password"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder={settings.apiKeyConfigured ? 'Leave blank to keep the saved key' : 'Paste the key once'}
                  autoComplete="off"
                />
                <p className="text-xs text-muted-foreground">
                  {settings.apiKeyConfigured
                    ? `Saved key: ${settings.apiKeyPreview}.`
                    : 'No key saved for this location yet.'}
                </p>
              </label>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  disabled={test.isPending}
                  onClick={() => test.mutate({})}
                >
                  <PlugZap className="size-4" />
                  Test connection
                </Button>
                {settings.apiKeyConfigured ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    disabled={save.isPending}
                    onClick={() => save.mutate({ handled_by: 'acentria_finance', api_key: '' })}
                  >
                    Clear key
                  </Button>
                ) : null}
              </div>

              {FINANCE_GROUPS.map((group) => (
                <ProfileGroupCard
                  key={group.key}
                  group={group}
                  values={profile[group.key]}
                  certPasswordConfigured={settings.certPasswordConfigured}
                  onChange={(field, value) => setProfileField(group.key, field, value)}
                />
              ))}
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="button"
              className="rounded-full bg-[#C20C0C] hover:bg-[#a40a0a]"
              disabled={save.isPending}
              onClick={() => save.mutate(buildFinanceHandlerPayload(handledBy, url, apiKey, profile))}
            >
              <CheckCircle2 className="size-4" />
              Save handler
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function StatusBadge({ settings }: { settings: FinanceHandlerSettings }) {
  const ready = settings.handledBy === 'acentria_finance' && settings.ready

  return (
    <div className="space-y-2">
      <p className="text-sm">
        Status:{' '}
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-semibold',
            ready ? 'bg-emerald-100 text-emerald-800' : 'bg-muted text-muted-foreground',
          )}
        >
          {ready ? 'Syncing' : 'Not active (save to enable)'}
        </span>
      </p>
      {settings.missing.length > 0 ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-semibold">Required before this location can sync:</p>
          <ul className="mt-1 list-inside list-disc">
            {settings.missing.map((path) => (
              <li key={path}>{describeMissingField(path)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

/** One card of inputs for a settings group (posting codes, receipts, payment methods, ...). */
function ProfileGroupCard({
  group,
  values,
  certPasswordConfigured,
  onChange,
}: {
  group: FinanceGroupDef
  values: Record<string, string>
  certPasswordConfigured: boolean
  onChange: (field: string, value: string) => void
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-border/60 bg-background p-4">
      <div>
        <h4 className="text-sm font-bold">{group.title}</h4>
        <p className="mt-0.5 text-xs text-muted-foreground">{group.description}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {group.fields.map((field) => (
          <label key={field.key} className="block space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {field.label}
              {field.required ? <span className="text-[#C20C0C]"> *</span> : null}
            </span>
            {field.envName ? <span className="block font-mono text-[10px] text-muted-foreground">{field.envName}</span> : null}
            <input
              type={field.secret ? 'password' : 'text'}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={values[field.key] ?? ''}
              onChange={(event) => onChange(field.key, event.target.value)}
              placeholder={
                field.secret && certPasswordConfigured ? 'Leave blank to keep the saved password' : field.placeholder
              }
              autoComplete="off"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

function HandlerCard({
  active,
  title,
  hint,
  icon: Icon,
  onClick,
}: {
  active: boolean
  title: string
  hint: string
  icon: typeof Building2
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-2xl border p-4 text-left transition-colors',
        active ? 'border-[#C20C0C] bg-red-50/60' : 'border-border bg-background hover:bg-muted/40',
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-[#0d1220] text-white">
        <Icon className="size-4" />
      </span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </button>
  )
}
