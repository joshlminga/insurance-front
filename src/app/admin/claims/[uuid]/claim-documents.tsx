import { MODULES } from '@/auth/module-keys'
import { useCan } from '@/auth/useCan'
import { buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/dev/core'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { UseApiMutation } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  documentsProgress,
  humanizeStatus,
  isDocumentSatisfied,
  type ClaimDetail,
  type ClaimDocumentSlot,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { useMotorDocumentDownload } from '@/utils/motor-document-download'
import { ShowToast } from '@/utils/utils'
import {
  BookOpen,
  ClipboardCheck,
  CreditCard,
  Download,
  Eye,
  FileText,
  Send,
  Upload,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { ClaimSurface, DocumentPopupLink } from '../claim-ui'

const fileAccept = '.pdf,.jpg,.jpeg,.png,.heic,.doc,.docx'

/** Icon per document slot. Slots we do not know get the plain file icon. */
const SLOT_ICONS: Record<string, LucideIcon> = {
  motor_certificate: FileText,
  identity_card: CreditCard,
  driving_licence: CreditCard,
  vehicle_logbook: BookOpen,
  repair_estimate: Wrench,
  valuation_report: ClipboardCheck,
}

const pillTone: Record<string, string> = {
  linked: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  received: 'bg-sky-50 text-sky-800 border-sky-200',
  requested: 'bg-amber-50 text-amber-900 border-amber-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
  pending: 'bg-red-50 text-[#C20C0C] border-red-200',
}

const smallButton = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 cursor-pointer rounded-lg px-3 text-xs')
const redOutline = 'border-red-200 text-[#C20C0C] hover:bg-red-50'

type ReviewPayload = {
  documentId: string
  decision: 'accepted' | 'rejected'
  note?: string
}

/** One document row: icon, name, state pill, and the buttons that fit its state. */
function DocumentRow({
  slot,
  busy,
  certificateBusy,
  onDownloadCertificate,
  onUpload,
  onRequest,
  onAccept,
  onReject,
}: {
  slot: ClaimDocumentSlot
  busy: boolean
  certificateBusy: boolean
  /** Given only on the Motor Certificate row, and only when the user may read certificates. */
  onDownloadCertificate?: () => void
  onUpload: (file: File) => void
  onRequest: () => void
  onAccept: () => void
  onReject: () => void
}) {
  const Icon = (slot.slotKey && SLOT_ICONS[slot.slotKey]) || FileText
  const satisfied = isDocumentSatisfied(slot)
  const awaitingReview = slot.state === 'received'

  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-border/50 bg-background/60 p-3">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-xl',
            satisfied ? 'bg-[#0d1220] text-white' : 'bg-red-50 text-[#C20C0C]',
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {slot.label}
            {slot.mandatory && <span className="ml-1.5 text-[10px] font-bold uppercase text-[#C20C0C]">Required</span>}
          </p>
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn('rounded-full border px-2 py-px text-[10px] font-semibold', pillTone[slot.state] ?? 'bg-muted')}>
              {humanizeStatus(slot.state)}
            </span>
            <span className="truncate">
              {slot.fileName ?? slot.requestNote ?? (satisfied ? 'On the policy' : 'No file yet')}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {slot.templateUrl && (
          <DocumentPopupLink className="mr-auto text-xs text-primary underline" href={slot.templateUrl}>
            Template
          </DocumentPopupLink>
        )}
        {slot.exampleUrl && (
          <DocumentPopupLink className={cn('text-xs text-primary underline', !slot.templateUrl && 'mr-auto')} href={slot.exampleUrl}>
            Sample
          </DocumentPopupLink>
        )}

        {slot.downloadUrl && (
          <>
            <DocumentPopupLink
              className={smallButton}
              href={slot.downloadUrl}
              aria-label={`View ${slot.label}`}
            >
              <Eye className="size-3.5" />
            </DocumentPopupLink>
            <DocumentPopupLink className={smallButton} href={slot.downloadUrl}>
              <Download className="size-3.5" />
              Download
            </DocumentPopupLink>
          </>
        )}

        {onDownloadCertificate && (
          <button type="button" className={smallButton} disabled={certificateBusy} onClick={onDownloadCertificate}>
            <Download className="size-3.5" />
            {certificateBusy ? 'Opening…' : 'Download'}
          </button>
        )}

        {awaitingReview && (
          <>
            <button type="button" className={smallButton} disabled={busy} onClick={onAccept}>
              Accept
            </button>
            <button type="button" className={cn(smallButton, redOutline)} disabled={busy} onClick={onReject}>
              Reject
            </button>
          </>
        )}

        {!satisfied && (
          <>
            {/* The label is the button; the real file input is hidden and uploads as soon as a file is picked. */}
            <label className={smallButton}>
              <Upload className="size-3.5" />
              Upload
              <input
                type="file"
                accept={fileAccept}
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) onUpload(file)
                }}
              />
            </label>
            <button type="button" className={cn(smallButton, redOutline)} onClick={onRequest}>
              {slot.state === 'requested' ? 'Re-request' : 'Request'}
            </button>
          </>
        )}
      </div>
    </li>
  )
}

/**
 * "Required documents": progress bar and one row per slot.
 * Request and reject notes open in small dialogs so the page does not grow a long form.
 */
export function ClaimDocuments({
  claim,
  orgContextHeaders,
  onChanged,
  onRequested,
}: {
  claim: ClaimDetail
  orgContextHeaders?: Record<string, string>
  onChanged: () => void
  onRequested: () => void
}) {
  const [note, setNote] = useState('')
  // Ids of the slots the clerk is about to request from the client.
  const [selected, setSelected] = useState<string[]>([])
  const [requestOpen, setRequestOpen] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<string | null>(null)
  const [rejectNote, setRejectNote] = useState('')

  // The policy certificate is a generated PDF, so it opens in a popup through the same endpoint
  // the Motor Certificates page uses.
  const { canModuleAction } = useCan()
  const canViewCertificate = canModuleAction(MODULES.DMVIC_CERTIFICATE, 'read')
  const certificateDownload = useMotorDocumentDownload((invoiceId) => `dmvic/motor/certificates/${invoiceId}`, 'Certificate')

  const progress = documentsProgress(claim.documents)
  const selectedLabels = claim.documents.filter((slot) => selected.includes(slot.id)).map((slot) => slot.label)

  const openRequest = (ids: string[]) => {
    setSelected(ids)
    setRequestOpen(true)
  }

  const upload = UseApiMutation<SubmitResponse, FormData>({
    url: (formData) => {
      const documentId = String(formData.get('_expected_document_id') ?? '')
      formData.delete('_expected_document_id')
      return CLAIMS_API.documentUpload(claim.uuid, documentId)
    },
    method: EMETHODS.POST,
    config: {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(orgContextHeaders ?? {}),
      },
    },
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Document uploaded')
        onChanged()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const requestDocs = UseApiMutation<SubmitResponse, {
    items: Array<{ expected_document_id: number; note?: string }>
  }>({
    url: CLAIMS_API.documentRequest(claim.uuid),
    method: EMETHODS.POST,
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Documents requested')
        setSelected([])
        setNote('')
        setRequestOpen(false)
        onChanged()
        onRequested()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const review = UseApiMutation<SubmitResponse, ReviewPayload>({
    url: (variables) => CLAIMS_API.documentReview(claim.uuid, variables.documentId),
    method: EMETHODS.POST,
    config: orgContextHeaders ? { headers: orgContextHeaders } : undefined,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Document reviewed')
        setRejectTarget(null)
        setRejectNote('')
        onChanged()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  return (
    <ClaimSurface rounded="3xl" padding="md" className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">
            Required <span className="text-[#C20C0C]">documents</span>
          </h3>
          <p className="text-sm text-muted-foreground">Approve client uploads or request what is missing.</p>
        </div>
        <button
          type="button"
          className={cn(buttonVariants({ size: 'sm' }), 'rounded-full bg-[#C20C0C] px-4 text-xs hover:bg-[#a00a0a]')}
          disabled={progress.toRequest.length === 0}
          onClick={() => openRequest(progress.toRequest.map((slot) => slot.id))}
        >
          <Send className="size-3.5" />
          Request pending ({progress.toRequest.length})
        </button>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            <span className="font-bold text-foreground">{progress.linked} of {progress.total}</span> documents linked
          </span>
          <span className="font-semibold text-muted-foreground">{progress.percent}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[#C20C0C]" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>

      {claim.documents.length === 0 && (
        <p className="text-sm text-muted-foreground">No document slots on this claim yet.</p>
      )}

      <ul className="flex flex-col gap-2">
        {claim.documents.map((slot) => (
          <DocumentRow
            key={slot.id}
            slot={slot}
            busy={upload.isPending || review.isPending}
            onUpload={(file) => {
              const formData = new FormData()
              formData.append('_expected_document_id', slot.id)
              formData.append('files[]', file)
              upload.mutate(formData)
            }}
            certificateBusy={certificateDownload.isPending}
            // Only people allowed to read certificates get the button (same rule as the claim search card).
            onDownloadCertificate={
              canViewCertificate && slot.certificateInvoiceId
                ? () => certificateDownload.mutate(slot.certificateInvoiceId!)
                : undefined
            }
            onRequest={() => openRequest([slot.id])}
            onAccept={() => review.mutate({ documentId: slot.id, decision: 'accepted' })}
            onReject={() => {
              setRejectTarget(slot.id)
              setRejectNote('')
            }}
          />
        ))}
      </ul>

      {/* Request note dialog */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request documents</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <p className="text-sm text-muted-foreground">Asking the client for: {selectedLabels.join(', ') || '—'}</p>
            <Label htmlFor="request-note">Request note</Label>
            <Textarea
              id="request-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What should the customer send?"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={selected.length === 0 || requestDocs.isPending}
                onClick={() => requestDocs.mutate({
                  items: selected.map((id) => ({
                    expected_document_id: Number(id),
                    note: note.trim() || undefined,
                  })),
                })}
              >
                {requestDocs.isPending ? 'Requesting…' : 'Send request'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Optional reject note */}
      <Dialog open={rejectTarget != null} onOpenChange={(open) => { if (!open) setRejectTarget(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject document</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <Label htmlFor="reject-note">Note (optional)</Label>
            <Textarea
              id="reject-note"
              rows={3}
              value={rejectNote}
              onChange={(event) => setRejectNote(event.target.value)}
              placeholder="Why is this file rejected?"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!rejectTarget || review.isPending}
                onClick={() => {
                  if (!rejectTarget) return
                  review.mutate({
                    documentId: rejectTarget,
                    decision: 'rejected',
                    note: rejectNote.trim() || undefined,
                  })
                }}
              >
                {review.isPending ? 'Saving…' : 'Reject'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </ClaimSurface>
  )
}
