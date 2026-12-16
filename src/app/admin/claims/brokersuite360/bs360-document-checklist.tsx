import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { FileText } from 'lucide-react'
import {
  BS360_DOCUMENT_ACCEPT,
  isAllowedBs360Document,
  type Bs360ChecklistDocument,
  type Bs360DocumentChoice,
} from './bs360-register-schema'
import { ClaimSurface } from '../claim-ui'
import { ShowToast } from '@/utils/utils'

type Bs360DocumentChecklistProps = {
  documents: Bs360ChecklistDocument[]
  choices: Record<number, Bs360DocumentChoice>
  files: Record<number, File | null>
  onChoice: (id: number, choice: Bs360DocumentChoice) => void
  onFile: (id: number, file: File | null) => void
}

/**
 * Checklist from BrokerSuite360 search.
 * Preselected rows are already on file. Other rows are Attach now or Supply later.
 */
export function Bs360DocumentChecklist({
  documents,
  choices,
  files,
  onChoice,
  onFile,
}: Bs360DocumentChecklistProps) {
  if (documents.length === 0) {
    return null
  }

  return (
    <ClaimSurface>
      <h3 className="mb-1 text-base font-bold">Documents</h3>
      <p className="mb-4 text-sm text-muted-foreground">
        Files are saved in Acensure. BrokerSuite360 still receives an empty document list until uploads are enabled there.
      </p>
      <ul className="flex flex-col gap-3">
        {documents.map((document) => {
          const choice = choices[document.id] ?? 'later'
          const file = files[document.id] ?? null

          return (
            <li key={document.id} className="rounded-xl border border-border/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <FileText className="size-4 text-muted-foreground" />
                    {document.title}
                  </p>
                  {document.preselected ? (
                    <p className="mt-1 text-xs text-emerald-700">On file with BrokerSuite360</p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Attach the file now, or supply it later from the claim page.
                    </p>
                  )}
                </div>
                {!document.preselected ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={choice === 'attach' ? 'default' : 'outline'}
                      className={cn(
                        'rounded-full',
                        choice === 'attach' ? 'bg-[#C20C0C] hover:bg-[#a00a0a]' : '',
                      )}
                      onClick={() => onChoice(document.id, 'attach')}
                    >
                      Attach now
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={choice === 'later' ? 'default' : 'outline'}
                      className={cn(
                        'rounded-full',
                        choice === 'later' ? 'bg-foreground text-background hover:bg-foreground/90' : '',
                      )}
                      onClick={() => {
                        onChoice(document.id, 'later')
                        onFile(document.id, null)
                      }}
                    >
                      Supply later
                    </Button>
                  </div>
                ) : null}
              </div>
              {!document.preselected && choice === 'attach' ? (
                <div className="mt-3">
                  <label className="inline-flex cursor-pointer items-center rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                    {file ? file.name : 'Choose file'}
                    <input
                      type="file"
                      accept={BS360_DOCUMENT_ACCEPT}
                      className="sr-only"
                      onChange={(event) => {
                        const next = event.target.files?.[0] ?? null
                        event.target.value = ''
                        if (!next) return
                        if (!isAllowedBs360Document(next)) {
                          ShowToast.error('Use PDF, DOC, DOCX, PNG, or JPG, up to 10 MB.')
                          return
                        }
                        onFile(document.id, next)
                      }}
                    />
                  </label>
                  {!file ? (
                    <p className="mt-1 text-xs text-red-600">A file is required when you attach now.</p>
                  ) : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </ClaimSurface>
  )
}
