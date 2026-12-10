import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button, ReusableSingleSelectApiInput, ReuseableInput } from '@/dev/core'
import { UseApiMutation } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  earliestClaimNotificationDate,
  type ClaimDetail,
  type EmailPreview,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { claimFieldClass } from '../claim-ui'
import { ClaimStatusDialog } from './claim-status-dialog'

function makeDetailsSchema(lossDate: string | null, orgNotified: string | null) {
  return z.object({
    handler_id: z.string().min(1, 'Choose a handler'),
    insurer_claim_number: z.string().optional(),
    claimed_amount: z.string().optional(),
    tat_days: z.string().optional(),
    notified_to_insurer_date: z.string().optional(),
  }).superRefine((data, ctx) => {
    const insurer = data.notified_to_insurer_date?.trim() ?? ''
    if (!insurer) return
    const earliest = earliestClaimNotificationDate(lossDate)
    if (insurer < earliest) {
      ctx.addIssue({
        code: 'custom',
        message: `Must be on or after ${earliest} (today or later, and at least 1 day after the date of loss)`,
        path: ['notified_to_insurer_date'],
      })
    }
    if (orgNotified && insurer < orgNotified) {
      ctx.addIssue({
        code: 'custom',
        message: 'Cannot be before the organization was notified',
        path: ['notified_to_insurer_date'],
      })
    }
  })
}

type DetailsValues = z.infer<ReturnType<typeof makeDetailsSchema>>

type ActionDialog = 'details' | 'status' | null

/**
 * Shared look of the three pill buttons in the banner.
 * Our Button wraps its content in a <span>, so that span is made a flex row
 * to keep the icon and the text on one line.
 */
const heroButton = 'h-9 rounded-full border px-4 text-xs font-semibold text-white [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5'

/**
 * Claim actions live behind buttons → dialogs so the detail page stays short.
 * The buttons are meant to sit inside the dark banner (ClaimHero `actions` slot).
 * PATCH claim and POST recheck live here; the status change is ClaimStatusDialog.
 */
export function ClaimActions({
  claim,
  orgContextHeaders,
  onChanged,
  onEmailPreview,
}: {
  claim: ClaimDetail
  orgContextHeaders?: Record<string, string>
  onChanged: () => void
  /** Status update email built by the API after a status change, for the agent to review and send. */
  onEmailPreview: (preview: EmailPreview) => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const [dialog, setDialog] = useState<ActionDialog>(null)
  const detailsSchema = makeDetailsSchema(claim.loss_date, claim.notifiedToOrganizationDate)
  const earliestNotice = earliestClaimNotificationDate(claim.loss_date)
  const orgNotified = claim.notifiedToOrganizationDate
  const insurerNoticeMin = orgNotified && orgNotified > earliestNotice ? orgNotified : earliestNotice
  const insurerLabel = claim.insurerName?.trim() || 'insurer'

  const detailsForm = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues: detailsFromClaim(claim),
  })

  useEffect(() => {
    detailsForm.reset(detailsFromClaim(claim))
    // Reset when the saved claim changes, not when the clerk is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    claim.uuid,
    claim.handlerId,
    claim.insurer_claim_number,
    claim.claimedAmount,
    claim.tatDays,
    claim.notifiedToInsurerDate,
  ])

  const patchClaim = UseApiMutation<SubmitResponse, DetailsValues>({
    url: CLAIMS_API.claim(claim.uuid),
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Claim updated')
        setDialog(null)
        onChanged()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const recheck = UseApiMutation<SubmitResponse, Record<string, never>>({
    url: CLAIMS_API.recheck(claim.uuid),
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Policy status re-checked')
        onChanged()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  return (
    <>
      {/* The three buttons sit on the dark banner, so the first two use a glass style. */}
      <Button type="button" className={`${heroButton} border-white/20 bg-white/10 hover:bg-white/20`} onClick={() => setDialog('details')}>
        <Pencil className="size-3.5" />
        Edit details
      </Button>
      <Button
        type="button"
        className={`${heroButton} border-white/20 bg-white/10 hover:bg-white/20`}
        disabled={claim.allowedNextStatuses.length === 0}
        onClick={() => setDialog('status')}
      >
        <RefreshCw className="size-3.5" />
        Change status
      </Button>
      <Button
        type="button"
        className={`${heroButton} border-[#C20C0C] bg-[#C20C0C] hover:bg-[#a00a0a]`}
        disabled={recheck.isPending}
        onClick={() => recheck.mutate({})}
      >
        <ShieldCheck className="size-3.5" />
        {recheck.isPending ? 'Checking…' : 'Re-check policy'}
      </Button>

      {/* Edit handler / insurer number / amount / TAT */}
      <Dialog open={dialog === 'details'} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit claim details</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3 py-2"
            onSubmit={detailsForm.handleSubmit((values) => {
              patchClaim.mutate({
                handler_id: values.handler_id,
                insurer_claim_number: values.insurer_claim_number?.trim() || undefined,
                claimed_amount: values.claimed_amount?.trim() || undefined,
                tat_days: values.tat_days?.trim() || undefined,
                notified_to_insurer_date: values.notified_to_insurer_date?.trim() || undefined,
              })
            })}
          >
            <Controller
              control={detailsForm.control}
              name="handler_id"
              render={({ field }) => (
                <ReusableSingleSelectApiInput
                  url={CLAIMS_API.handlers}
                  value={field.value}
                  onChange={field.onChange}
                  label="Handler"
                  required
                  labelKey="name"
                  valueKey="id"
                  config={orgConfig}
                  selectedOption={claim.handlerId ? {
                    value: claim.handlerId,
                    label: claim.handler_name || 'Current handler',
                  } : undefined}
                />
              )}
            />
            <ReuseableInput
              control={detailsForm.control}
              name="insurer_claim_number"
              label="Insurer claim number"
              className={claimFieldClass}
            />
            <ReuseableInput
              control={detailsForm.control}
              name="claimed_amount"
              label="Claimed amount"
              thousandsSeparator
              step="0.01"
              className={claimFieldClass}
            />
            <ReuseableInput
              control={detailsForm.control}
              name="tat_days"
              label="TAT (days)"
              type="number"
              min="1"
              className={claimFieldClass}
            />
            <ReuseableInput
              control={detailsForm.control}
              name="notified_to_insurer_date"
              label={`Date notified to ${insurerLabel}`}
              type="date"
              min={insurerNoticeMin}
              className={claimFieldClass}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={patchClaim.isPending}>
                {patchClaim.isPending ? 'Saving…' : 'Save details'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ClaimStatusDialog
        claim={claim}
        open={dialog === 'status'}
        onOpenChange={(open) => setDialog(open ? 'status' : null)}
        orgContextHeaders={orgContextHeaders}
        insurerNumberPending={
          (detailsForm.getValues('insurer_claim_number')?.trim() ?? '') !== (claim.insurer_claim_number?.trim() ?? '')
        }
        onNeedsInsurerNumber={(message) => {
          ShowToast.error(message)
          setDialog('details')
        }}
        onChanged={onChanged}
        onEmailPreview={onEmailPreview}
      />
    </>
  )
}

function detailsFromClaim(claim: ClaimDetail): DetailsValues {
  return {
    handler_id: claim.handlerId,
    insurer_claim_number: claim.insurer_claim_number ?? '',
    claimed_amount: claim.claimedAmount,
    tat_days: claim.tatDays,
    notified_to_insurer_date: claim.notifiedToInsurerDate ?? '',
  }
}
