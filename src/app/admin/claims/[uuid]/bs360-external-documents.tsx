import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { UseApiMutation } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  type ClaimDetail,
  type ExternalClaimDocumentItem,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { Download, FileText, Upload } from 'lucide-react'
import { ClaimSurface, DocumentPopupLink } from '../claim-ui'
import {
  BS360_DOCUMENT_ACCEPT,
  isAllowedBs360Document,
} from '../brokersuite360/bs360-register-schema'

const smallButton = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 cursor-pointer rounded-lg px-3 text-xs')

const stateLabel: Record<string, string> = {
  on_file: 'On file',
  attached: 'Attached',
  outstanding: 'Outstanding',
}

const stateClass: Record<string, string> = {
  on_file: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  attached: 'bg-sky-50 text-sky-800 border-sky-200',
  outstanding: 'bg-amber-50 text-amber-900 border-amber-200',
}

/**
 * BrokerSuite360 documents stored in Acensure.
 * Uploads stay local until BrokerSuite360 accepts document ids again.
 */
export function Bs360ExternalDocuments({
  claim,
  orgContextHeaders,
  onChanged,
}: {
  claim: ClaimDetail
  orgContextHeaders?: Record<string, string>
  onChanged: () => void
}) {
  const documents = claim.externalDocuments
  const items = documents?.items ?? []

  const upload = UseApiMutation<SubmitResponse, FormData>({
    url: CLAIMS_API.externalDocumentUpload(claim.uuid),
    method: EMETHODS.POST,
    config: {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(orgContextHeaders ?? {}),
      },
    },
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Document saved in Acensure')
        onChanged()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const attach = (documentId: number, file: File) => {
    if (!isAllowedBs360Document(file)) {
      ShowToast.error('Use PDF, DOC, DOCX, PNG, or JPG, up to 10 MB.')
      return
    }
    const form = new FormData()
    form.append('document_id', String(documentId))
    form.append('file', file)
    upload.mutate(form)
  }

  return (
    <ClaimSurface rounded="3xl" padding="md" className="h-full">
      <h3 className="text-lg font-bold">External documents</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Files are saved in Acensure. BrokerSuite360 has not received them yet.
      </p>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No BrokerSuite360 checklist was saved on this claim.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <ExternalDocumentRow
              key={item.id}
              item={item}
              busy={upload.isPending}
              onAttach={(file) => attach(item.id, file)}
            />
          ))}
        </ul>
      )}
    </ClaimSurface>
  )
}

function ExternalDocumentRow({
  item,
  busy,
  onAttach,
}: {
  item: ExternalClaimDocumentItem
  busy: boolean
  onAttach: (file: File) => void
}) {
  const label = stateLabel[item.state] ?? item.state
  const tone = stateClass[item.state] ?? 'bg-muted text-muted-foreground border-border'
  const canAttach = item.state !== 'on_file'

  return (
    <li className="rounded-xl border border-border/70 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="size-4 text-muted-foreground" />
            {item.title}
          </p>
          {item.originalName ? (
            <p className="mt-1 text-xs text-muted-foreground">{item.originalName}</p>
          ) : null}
        </div>
        <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-semibold', tone)}>
          {label}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {item.downloadUrl ? (
          <DocumentPopupLink href={item.downloadUrl} className={smallButton}>
            <Download className="size-3.5" />
            Download
          </DocumentPopupLink>
        ) : null}
        {canAttach ? (
          <label className={smallButton}>
            <Upload className="size-3.5" />
            {item.state === 'attached' ? 'Replace' : 'Attach'}
            <input
              type="file"
              accept={BS360_DOCUMENT_ACCEPT}
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) onAttach(file)
              }}
            />
          </label>
        ) : null}
      </div>
    </li>
  )
}
