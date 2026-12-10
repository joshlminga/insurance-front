import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button, ReusableSelect, ReuseableInput } from '@/dev/core'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  confirmationMessage,
  normalizeStatusCatalog,
  readEmailPreview,
  type ClaimDetail,
  type EmailPreview,
  type StatusField,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, FilePenLine } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch, type Resolver } from 'react-hook-form'
import { claimFieldClass } from '../claim-ui'
import {
  NEEDS_INSURER_NUMBER,
  buildStatusFormData,
  buildStatusSchema,
  emptyStatusValues,
  type StatusFormValues,
} from './claim-status-form'

/** Same list as config claims.files.allowed_extensions on the API. */
const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.heic,.doc,.docx'

/**
 * "Update Claim Status": STATUS → REASON → DETAILS (fields depend on the reason) → DESCRIPTION.
 * Reasons and their fields come from GET claims/status-catalog. On success the API returns a
 * status_update email preview, handed to `onEmailPreview` so the agent can review and send it.
 */
export function ClaimStatusDialog({
  claim,
  open,
  onOpenChange,
  orgContextHeaders,
  insurerNumberPending,
  onNeedsInsurerNumber,
  onChanged,
  onEmailPreview,
}: {
  claim: ClaimDetail
  open: boolean
  onOpenChange: (open: boolean) => void
  orgContextHeaders?: Record<string, string>
  /** Insurer claim number typed in "Edit details" but not saved yet. */
  insurerNumberPending: boolean
  onNeedsInsurerNumber: (message: string) => void
  onChanged: () => void
  onEmailPreview: (preview: EmailPreview) => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const [confirmText, setConfirmText] = useState<string | null>(null)
  const [pending, setPending] = useState<StatusFormValues | null>(null)

  const catalogQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.statusCatalog,
    queryKey: ['claims/status-catalog'],
    config: orgConfig,
    queryOptions: { enabled: open, staleTime: 5 * 60 * 1000 },
  })
  const catalog = useMemo(() => normalizeStatusCatalog(catalogQuery.data), [catalogQuery.data])

  const resolver: Resolver<StatusFormValues> = (values, context, options) =>
    zodResolver(buildStatusSchema(catalog, values.status, values.reason_code))(values, context, options as never) as never

  const form = useForm<StatusFormValues>({ resolver, defaultValues: emptyStatusValues })
  const status = useWatch({ control: form.control, name: 'status' })
  const reasonCode = useWatch({ control: form.control, name: 'reason_code' })
  const reasons = catalog.reasons[status] ?? []
  const reason = reasons.find((item) => item.code === reasonCode) ?? null

  // A new status clears the reason and details; a status with one reason picks it straight away.
  useEffect(() => {
    form.setValue('details', {})
    form.setValue('reason_code', reasons.length === 1 ? reasons[0].code : '')
    form.clearErrors()
    // Only react to a different status (or the catalog arriving), not to every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, catalogQuery.data])

  useEffect(() => {
    form.setValue('details', {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reasonCode])

  const close = () => {
    form.reset(emptyStatusValues)
    setPending(null)
    setConfirmText(null)
    onOpenChange(false)
  }

  const changeStatus = UseApiMutation<SubmitResponse, FormData>({
    url: CLAIMS_API.status(claim.uuid),
    method: EMETHODS.POST,
    config: { headers: { 'Content-Type': 'multipart/form-data', ...(orgContextHeaders ?? {}) } },
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Status updated')
        const preview = readEmailPreview(response)
        close()
        onChanged()
        if (preview) onEmailPreview(preview)
      },
      onError: (error, variables) => {
        const warning = confirmationMessage(error)
        if (warning && !variables.has('confirm_warnings')) {
          setConfirmText(warning)
          return
        }
        ShowToast.error(extractErrorMessage(error))
      },
    },
  })

  const submit = (values: StatusFormValues, confirmWarnings = false) => {
    if (NEEDS_INSURER_NUMBER.includes(values.status)) {
      if (insurerNumberPending) {
        onNeedsInsurerNumber('Save the insurer claim number before changing status.')
        return
      }
      if (!claim.insurer_claim_number?.trim()) {
        onNeedsInsurerNumber('Add the insurer claim number before this status.')
        return
      }
    }
    setPending(values)
    changeStatus.mutate(buildStatusFormData(values, reason, { confirmWarnings }))
  }

  const noNextStatus = claim.allowedNextStatuses.length === 0

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => { if (!next) close() }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-0 sm:max-w-2xl">
          <DialogHeader className="rounded-t-lg bg-[#0d1220] px-6 py-4 text-white">
            <DialogTitle className="flex items-center gap-3 text-base font-semibold">
              <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
                <FilePenLine className="size-4" />
              </span>
              Update Claim Status
            </DialogTitle>
          </DialogHeader>

          <form className="grid gap-4 px-6 pb-6" onSubmit={form.handleSubmit((values) => submit(values))}>
            <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-lg border border-border/60 bg-muted/40 px-4 py-2.5 text-sm">
              <span><span className="mr-2 text-xs uppercase tracking-wide text-muted-foreground">Claim:</span>{claim.claim_number}</span>
              <span><span className="mr-2 text-xs uppercase tracking-wide text-muted-foreground">Currently:</span>{claim.status_label}</span>
            </div>

            {noNextStatus ? (
              <p className="text-sm text-muted-foreground">No further status changes from here.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ReusableSelect
                  control={form.control}
                  name="status"
                  label="Status"
                  placeholder="Select a status"
                  options={claim.allowedNextStatuses}
                  required
                />
                {reasons.length > 0 ? (
                  <ReusableSelect
                    control={form.control}
                    name="reason_code"
                    label="Reason"
                    placeholder="Select a reason"
                    options={reasons.map((item) => ({ value: item.code, label: item.label }))}
                    required
                  />
                ) : (
                  <ReuseableInput
                    control={form.control}
                    name="reason"
                    label="Reason (optional)"
                    placeholder="Leave blank to use the default reason"
                    className={claimFieldClass}
                  />
                )}
              </div>
            )}

            {catalogQuery.isPending && status && <p className="text-sm text-muted-foreground">Loading reasons…</p>}

            {reason?.sections.map((section) => (
              <fieldset key={`${reason.code}-${section.key}`} className="grid gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4">
                <legend className="sr-only">{section.label}</legend>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">{section.label}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {section.fields.map((field) => (
                    <StatusDetailField
                      key={`${reason.code}-${field.key}`}
                      field={field}
                      form={form}
                      missingDocuments={claim.missingDocuments.map((document) => document.label)}
                    />
                  ))}
                </div>
              </fieldset>
            ))}

            {reasons.length > 0 && (
              <div className="grid gap-1">
                <ReuseableInput
                  control={form.control}
                  name="description"
                  label={catalog.description.label}
                  type="textarea"
                  rows={4}
                  placeholder={catalog.description.placeholder}
                  required={catalog.description.required}
                  className="min-h-24 w-full rounded-xl border border-border/70 bg-background"
                />
                {catalog.description.helpText && (
                  <p className="text-xs text-muted-foreground">{catalog.description.helpText}</p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={changeStatus.isPending || noNextStatus || catalogQuery.isPending}>
                {changeStatus.isPending ? 'Updating…' : 'Submit'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmText != null} onOpenChange={(next) => { if (!next) setConfirmText(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Continue with this status?</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">{confirmText}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmText(null)
                if (pending) submit(pending, true)
              }}
            >
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/** One field in a DETAILS section. The automated list is read-only and filled from the claim's missing documents. */
function StatusDetailField({
  field,
  form,
  missingDocuments,
}: {
  field: StatusField
  form: ReturnType<typeof useForm<StatusFormValues>>
  missingDocuments: string[]
}) {
  const name = `details.${field.key}` as const

  if (field.type === 'automated_list') {
    return (
      <div className="grid gap-1.5 sm:col-span-2">
        <p className="text-sm font-medium">
          {field.label}
          {field.required && <span className="ml-1 text-red-500">*</span>}
        </p>
        {missingDocuments.length ? (
          <ol className="max-h-48 list-decimal overflow-y-auto rounded-xl border border-border/70 bg-background py-2 pl-9 pr-3 text-sm">
            {missingDocuments.map((label, index) => <li key={`${label}-${index}`}>{label}</li>)}
          </ol>
        ) : (
          <p className={cn('flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800')}>
            <AlertTriangle className="size-4 shrink-0" />
            No documents are missing on this claim. Choose another status.
          </p>
        )}
        <p className="text-xs text-muted-foreground">Filled in by the system from the documents not yet received.</p>
      </div>
    )
  }

  return (
    <ReuseableInput
      control={form.control}
      name={name}
      label={field.label}
      type={field.type === 'number' ? 'text' : field.type}
      thousandsSeparator={field.type === 'number'}
      placeholder={field.placeholder ?? (field.type === 'number' && field.currency ? `Amount in ${field.currency}` : undefined)}
      accept={field.type === 'file' ? FILE_ACCEPT : undefined}
      required={field.required}
      className={claimFieldClass}
    />
  )
}
