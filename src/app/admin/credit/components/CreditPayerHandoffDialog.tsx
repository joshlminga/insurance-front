import {
  assignCreditInvoicePayer,
  fetchCreditPayerOptions,
  type CreditPayerOption,
  type CreditPayerSnapshot,
} from "@/app/admin/credit/credit-payer"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { extractErrorMessage } from "@/utils/helpers"
import { ShowToast } from "@/utils/utils"
import React from "react"

type CreditPayerHandoffDialogProps = {
  open: boolean
  invoiceId: string
  snapshot: CreditPayerSnapshot | null
  currentUserId: number | null
  onOpenChange: (open: boolean) => void
  /** Called after this user takes over as payer, so checkout can debit their wallet. */
  onPaySelf: () => Promise<void>
}

/**
 * Shown when credit checkout is blocked because the logged-in user is not the
 * quote processor. Users with finance-control.assign can pay themselves or
 * assign another eligible user, who must then log in and pay.
 */
export function CreditPayerHandoffDialog({
  open,
  invoiceId,
  snapshot,
  currentUserId,
  onOpenChange,
  onPaySelf,
}: CreditPayerHandoffDialogProps) {
  const [options, setOptions] = React.useState<CreditPayerOption[]>([])
  const [selectedUserId, setSelectedUserId] = React.useState<string>("")
  const [isLoadingOptions, setIsLoadingOptions] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setSelectedUserId("")
      return
    }

    let cancelled = false
    setIsLoadingOptions(true)
    fetchCreditPayerOptions(invoiceId)
      .then((rows) => {
        if (!cancelled) setOptions(rows)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          ShowToast.error(extractErrorMessage(error) || "Could not load credit payers.")
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingOptions(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, invoiceId])

  const payerName = snapshot?.payer.name || "another user"

  const handlePaySelf = async () => {
    if (currentUserId == null) {
      ShowToast.error("Could not resolve the logged-in user.")
      return
    }

    setIsSubmitting(true)
    try {
      await assignCreditInvoicePayer(invoiceId, currentUserId)
      await onPaySelf()
      onOpenChange(false)
    } catch (error) {
      ShowToast.error(extractErrorMessage(error) || "Could not take over credit payment.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAssign = async () => {
    const userId = Number(selectedUserId)
    if (!Number.isFinite(userId) || userId <= 0) {
      ShowToast.error("Select a user to assign.")
      return
    }

    setIsSubmitting(true)
    try {
      const assigned = await assignCreditInvoicePayer(invoiceId, userId)
      const assignedName = assigned.payer.name || "The assigned user"
      ShowToast.success(`${assignedName} must log in and pay this invoice with credit.`)
      onOpenChange(false)
    } catch (error) {
      ShowToast.error(extractErrorMessage(error) || "Could not assign the credit payer.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Credit payer required</DialogTitle>
          <DialogDescription>
            This invoice is currently payable by {payerName}. You can pay with
            your own credit, or assign another eligible user to log in and pay.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-sm font-medium">Assign another user</p>
          <Select
            value={selectedUserId}
            onValueChange={setSelectedUserId}
            disabled={isLoadingOptions || isSubmitting}
          >
            <SelectTrigger className="w-full">
              <SelectValue
                placeholder={
                  isLoadingOptions ? "Loading users…" : "Select a credit payer"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.user_id} value={String(option.user_id)}>
                  {option.user?.name || option.user?.email || `User ${option.user_id}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting || !selectedUserId}
            onClick={() => {
              void handleAssign()
            }}
          >
            Assign payer
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              void handlePaySelf()
            }}
          >
            Pay with my credit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
