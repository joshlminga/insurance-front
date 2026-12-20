import {
  buildFinanceCustomerPayload,
  confirmFinanceCustomer,
  validateFinanceCustomerContact,
  type FinanceCustomerContact,
  type FinanceCustomerSummary,
} from "@/app/admin/finance/finance-customer"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { extractErrorMessage } from "@/utils/helpers"
import React from "react"

type Step = "ask" | "other" | "summary"

type FinanceCustomerConfirmDialogProps = {
  open: boolean
  purchaseId: string
  /** Payer details just entered on the invoice step. */
  payer: FinanceCustomerContact
  onOpenChange: (open: boolean) => void
  /** Called after the operator reviews the Finance identity summary; continue creating invoices. */
  onConfirmed: (summary: FinanceCustomerSummary | null) => void
}

/**
 * Acentria Finance self-quotes: before invoices are created, confirm who the Finance customer is.
 * Yes keeps the payer (the processor). No attaches or creates the real customer by email or phone.
 */
export function FinanceCustomerConfirmDialog({
  open,
  purchaseId,
  payer,
  onOpenChange,
  onConfirmed,
}: FinanceCustomerConfirmDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        {/* Body mounts on open, so each opening starts fresh at the question. */}
        {open ? (
          <FinanceCustomerConfirmBody
            purchaseId={purchaseId}
            payer={payer}
            isSubmitting={isSubmitting}
            setIsSubmitting={setIsSubmitting}
            onConfirmed={onConfirmed}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FinanceCustomerConfirmBody({
  purchaseId,
  payer,
  isSubmitting,
  setIsSubmitting,
  onConfirmed,
}: {
  purchaseId: string
  payer: FinanceCustomerContact
  isSubmitting: boolean
  setIsSubmitting: (value: boolean) => void
  onConfirmed: (summary: FinanceCustomerSummary | null) => void
}) {
  const [step, setStep] = React.useState<Step>("ask")
  const [contact, setContact] = React.useState<FinanceCustomerContact>(payer)
  const [error, setError] = React.useState<string | null>(null)
  const [summary, setSummary] = React.useState<FinanceCustomerSummary | null>(null)

  const submit = async (recordPayerAsCustomer: boolean) => {
    if (!recordPayerAsCustomer) {
      const validation = validateFinanceCustomerContact(contact)
      if (validation) {
        setError(validation)
        return
      }
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const result = await confirmFinanceCustomer(
        purchaseId,
        buildFinanceCustomerPayload(recordPayerAsCustomer, contact),
      )
      setSummary(result)
      setStep("summary")
    } catch (caught) {
      setError(extractErrorMessage(caught) || "Could not confirm the Finance customer.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateContact = (field: keyof FinanceCustomerContact) =>
    (event: React.ChangeEvent<HTMLInputElement>) => setContact((current) => ({ ...current, [field]: event.target.value }))

  return (
    <>
        {step === "ask" ? (
          <>
            <DialogHeader>
              <DialogTitle>Acentria Finance customer</DialogTitle>
              <DialogDescription>
                Record this payer as the customer in Acentria Finance?
              </DialogDescription>
            </DialogHeader>
            <ContactCard contact={payer} />
            {error ? <ErrorText message={error} /> : null}
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => { setError(null); setStep("other") }}>
                No, enter the customer
              </Button>
              <Button type="button" disabled={isSubmitting} onClick={() => void submit(true)}>
                Yes, record payer
              </Button>
            </DialogFooter>
          </>
        ) : null}

        {step === "other" ? (
          <>
            <DialogHeader>
              <DialogTitle>Who is the customer?</DialogTitle>
              <DialogDescription>
                Enter the customer name and their email or phone. An existing customer is reused; otherwise a new one is created.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Field label="Customer name" value={contact.name} onChange={updateContact("name")} autoComplete="name" />
              <Field label="Email" type="email" value={contact.email} onChange={updateContact("email")} autoComplete="email" />
              <Field label="Phone" type="tel" value={contact.phone} onChange={updateContact("phone")} autoComplete="tel" />
              <p className="text-xs text-muted-foreground">
                Email or phone is enough. If they belong to two different clients, keep only one.
              </p>
            </div>
            {error ? <ErrorText message={error} /> : null}
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => { setError(null); setStep("ask") }}>
                Back
              </Button>
              <Button type="button" disabled={isSubmitting} onClick={() => void submit(false)}>
                {isSubmitting ? "Saving…" : "Save customer"}
              </Button>
            </DialogFooter>
          </>
        ) : null}

        {step === "summary" ? (
          <>
            <DialogHeader>
              <DialogTitle>Finance customer</DialogTitle>
              <DialogDescription>
                Invoices will be created in Acentria Finance for this customer.
              </DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-sm">
              <SummaryRow label="Name" value={summary?.name} />
              <SummaryRow label="Email" value={summary?.email} />
              <SummaryRow label="Phone" value={summary?.phone} />
              <SummaryRow label="KRA PIN" value={summary?.tax_pin} />
              <SummaryRow label="ID Number" value={summary?.id_number} />
            </dl>
            <DialogFooter>
              <Button type="button" onClick={() => onConfirmed(summary)}>
                Continue
              </Button>
            </DialogFooter>
          </>
        ) : null}
    </>
  )
}

function ContactCard({ contact }: { contact: FinanceCustomerContact }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-sm">
      <SummaryRow label="Name" value={contact.name} />
      <SummaryRow label="Email" value={contact.email} />
      <SummaryRow label="Phone" value={contact.phone} />
    </dl>
  )
}

function SummaryRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-all">{value && value.trim() !== "" ? value : "—"}</dd>
    </>
  )
}

function Field({
  label,
  ...inputProps
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <input
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
        {...inputProps}
      />
    </label>
  )
}

function ErrorText({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  )
}
