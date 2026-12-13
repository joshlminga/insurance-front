import { Button } from '@/components/ui/button'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizeClaimHandlerSettings,
  type ClaimHandlerSettings,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { Building2, CheckCircle2, PlugZap, Shield } from 'lucide-react'
import { useState } from 'react'
import { ClaimSurface } from '../claim-ui'

type HandlerChoice = 'acensure360' | 'brokersuite360'

/**
 * "Claim Handled By" tab: pick Acensure360 (default) or BrokerSuite360,
 * and store the portal token server-side only.
 */
export function SettingsClaimHandler({
  orgContextHeaders,
  selectedLocationId,
}: {
  orgContextHeaders?: Record<string, string>
  selectedLocationId: string
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined

  const query = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.claimHandler,
    config: orgConfig,
    queryKey: [CLAIMS_API.claimHandler, selectedLocationId],
  })

  const settings = normalizeClaimHandlerSettings(query.data)
  const [handledBy, setHandledBy] = useState<HandlerChoice>(settings.handledBy)
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl)
  const [token, setToken] = useState('')
  const [loadedKey, setLoadedKey] = useState('')

  // Reload local form state when the API payload changes (location switch / save).
  const sourceKey = `${settings.handledBy}|${settings.baseUrl}|${settings.tokenPreview}|${settings.mode}`
  if (loadedKey !== sourceKey && !query.isLoading) {
    setLoadedKey(sourceKey)
    setHandledBy(settings.handledBy)
    setBaseUrl(settings.baseUrl)
    setToken('')
  }

  const save = UseApiMutation<
    SubmitResponse,
    { handled_by: HandlerChoice; base_url?: string; token?: string }
  >({
    url: CLAIMS_API.claimHandler,
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Claim handler saved')
        setToken('')
        void query.refetch()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const test = UseApiMutation<
    SubmitResponse,
    { policy_number: string; q: string }
  >({
    url: CLAIMS_API.claimHandlerTest,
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

  const onSave = () => {
    const payload: { handled_by: HandlerChoice; base_url?: string; token?: string } = {
      handled_by: handledBy,
    }
    if (handledBy === 'brokersuite360') {
      if (baseUrl.trim()) payload.base_url = baseUrl.trim()
      if (token.trim() !== '') payload.token = token.trim()
    }
    save.mutate(payload)
  }

  return (
    <ClaimSurface rounded="3xl" padding="lg" className="max-w-3xl space-y-6">
      <div>
        <h3 className="text-lg font-bold">
          Claim <span className="text-[#C20C0C]">Handled By</span>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose whether this organization registers claims inside Acensure360 or sends them to BrokerSuite360.
        </p>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading handler settings…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <HandlerCard
              active={handledBy === 'acensure360'}
              title="Acensure360"
              hint="Full claims process inside Acensure"
              icon={Building2}
              onClick={() => setHandledBy('acensure360')}
            />
            <HandlerCard
              active={handledBy === 'brokersuite360'}
              title="BrokerSuite360"
              hint="External portal — Acensure still stores a local claim"
              icon={Shield}
              onClick={() => setHandledBy('brokersuite360')}
            />
          </div>

          {handledBy === 'brokersuite360' ? (
            <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
              <ModeBadge settings={settings} />

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Base URL
                </span>
                <input
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={baseUrl}
                  onChange={(event) => setBaseUrl(event.target.value)}
                  placeholder="https://bd-broking.acentriagroup.com/api/client-portal"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Portal token (cp_…)
                </span>
                <input
                  type="password"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder={settings.tokenConfigured ? 'Leave blank to keep the saved token' : 'Paste token once'}
                  autoComplete="off"
                />
                {settings.tokenConfigured ? (
                  <p className="text-xs text-muted-foreground">
                    Saved token: {settings.tokenPreview}. Clear by saving an empty token after asking an admin (send token: &quot;&quot;).
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Without a token, Acensure uses mock responses when mock mode is enabled.
                  </p>
                )}
              </label>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  disabled={test.isPending}
                  onClick={() =>
                    test.mutate({
                      policy_number: 'POL-0006/2026',
                      q: 'KAE021E',
                    })
                  }
                >
                  <PlugZap className="size-4" />
                  Test connection
                </Button>
                {settings.tokenConfigured ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    disabled={save.isPending}
                    onClick={() =>
                      save.mutate({
                        handled_by: 'brokersuite360',
                        token: '',
                      })
                    }
                  >
                    Clear token
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="button"
              className="rounded-full bg-[#C20C0C] hover:bg-[#a40a0a]"
              disabled={save.isPending}
              onClick={onSave}
            >
              <CheckCircle2 className="size-4" />
              Save handler
            </Button>
          </div>
        </>
      )}
    </ClaimSurface>
  )
}

function ModeBadge({ settings }: { settings: ClaimHandlerSettings }) {
  const label =
    settings.mode === 'live'
      ? 'Live'
      : settings.mode === 'mock'
        ? 'Mock'
        : 'Not configured'

  return (
    <p className="text-sm">
      Status:{' '}
      <span
        className={cn(
          'rounded-full px-2.5 py-0.5 text-xs font-semibold',
          settings.mode === 'live' && 'bg-emerald-100 text-emerald-800',
          settings.mode === 'mock' && 'bg-amber-100 text-amber-800',
          settings.mode === 'unconfigured' && 'bg-muted text-muted-foreground',
        )}
      >
        {label}
      </span>
    </p>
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
