/**
 * React hook that runs "Sync with Finance" for one finance table.
 *
 * What it does on the page:
 * 1. Reads abilities from the auth store (same pattern as other admin pages).
 * 2. Exposes the row action only for a platform super admin.
 * 3. POSTs to the URL chosen by buildFinanceManualSyncUrl.
 * 4. Toasts the API message + step summary, or extractErrorMessage on HTTP errors.
 * 5. Refetches the list after HTTP 200 (success, skipped, or partial).
 * 6. Tells the table which row is loading while that row's sync is in flight.
 */
import {
  buildFinanceManualSyncActions,
  buildFinanceManualSyncToast,
  buildFinanceManualSyncUrl,
  canShowFinanceManualSync,
  isFinanceManualSyncRowLoading,
  resolveFinanceManualSyncId,
  type FinanceManualSyncKind,
  type FinanceManualSyncRow,
} from '@/app/admin/finance/finance-manual-sync'
import { UseApiMutation } from '@/hooks/hooks'
import { useAuthStore } from '@/stores/auth-store'
import type { SingleActionsHandler, SubmitResponse } from '@/types/types'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'

/** Variables passed into UseApiMutation. `id` is only used to know which row is loading. */
type FinanceManualSyncVariables = {
  id: number | string
  url: string
}

type UseFinanceManualSyncOptions = {
  kind: FinanceManualSyncKind
  /** Reload the table after a completed, skipped, or partial sync. */
  refetch?: () => Promise<unknown>
  /**
   * Invoice and receipt report pages send X-Organization-Location-Id.
   * Transactions pages currently do not, so they omit this.
   */
  orgContextHeaders?: Record<string, string> | null
}

export function useFinanceManualSync<T extends FinanceManualSyncRow>({
  kind,
  refetch,
  orgContextHeaders,
}: UseFinanceManualSyncOptions) {
  const abilities = useAuthStore((state) => state.abilities)
  const isSuperAdmin = canShowFinanceManualSync(abilities)

  const mutation = UseApiMutation<SubmitResponse, FinanceManualSyncVariables>({
    // The helper already built the full path; UseApiMutation POSTs to that URL.
    url: ({ url }) => url,
    method: EMETHODS.POST,
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    mutationOptions: {
      onSuccess: (response) => {
        const toast = buildFinanceManualSyncToast(response)
        ShowToast[toast.type](toast.message)
        if (refetch) {
          void refetch()
        }
      },
      onError: (error) => {
        ShowToast.error(extractErrorMessage(error) || 'Finance sync failed')
      },
    },
  })

  const startSync = (row: T) => {
    const id = resolveFinanceManualSyncId(kind, row)
    const url = buildFinanceManualSyncUrl(kind, row)
    if (id === null || !url) {
      ShowToast.error('Cannot sync this row: id is missing')
      return
    }
    mutation.mutate({ id, url })
  }

  const actions: SingleActionsHandler<T>[] = buildFinanceManualSyncActions(
    isSuperAdmin,
    startSync,
  )

  const isRowLoading = (row: T) =>
    isFinanceManualSyncRowLoading(
      mutation.isPending,
      mutation.variables?.id,
      kind,
      row,
    )

  return {
    isSuperAdmin,
    actions,
    isRowLoading,
    mutation,
  }
}
