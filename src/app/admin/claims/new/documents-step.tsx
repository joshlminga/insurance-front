import { cn } from '@/lib/utils'
import type { PolicyDocumentSlot } from '@/utils/claims'
import {
  Clock,
  Eye,
  FileUp,
  Hourglass,
  Info,
  Link2,
  Mail,
  RefreshCw,
  Send,
  Upload,
  X,
} from 'lucide-react'
import { useId, useState, type DragEvent, type ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { openDocumentPopup } from '@/utils/motor-document-download'
import { ClaimSurface, DocumentPopupLink } from '../claim-ui'
import type { ClaimRegisterValues } from '../claims-schema'
import { formatFileSize, type DocumentReadiness } from './register-helpers'

const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.heic,.doc,.docx'

/** "ID_front.jpg" -> "JPG". Used for the dark square on the file row. */
function extensionOf(name: string): string {
  const ext = name.split('.').pop() ?? ''
  return ext.length > 0 && ext.length <= 4 ? ext.toUpperCase() : 'FILE'
}

/** Required (red), Optional (grey) or On policy (outlined with a link icon). */
function SlotPill({ slot }: { slot: PolicyDocumentSlot }) {
  if (slot.found) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
        <Link2 className="size-3" />
        On policy
      </span>
    )
  }
  return slot.mandatory ? (
    <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-[#C20C0C]">
      Required
    </span>
  ) : (
    <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
      Optional
    </span>
  )
}

/** A file row: dark extension square, name, small note, and icon buttons. */
function FileRow({
  badge,
  name,
  note,
  actions,
}: {
  badge: string
  name: string
  note: string
  actions: ReactNode
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background px-3 py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#0d1220] text-[10px] font-bold text-white">
        {badge}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{note}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">{actions}</div>
    </div>
  )
}

const iconButton =
  'flex size-8 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition hover:bg-muted'

/** One document of the checklist: pill, then either the attached file or a drop zone. */
function DocumentCard({
  slot,
  file,
  onFileChange,
}: {
  slot: PolicyDocumentSlot
  file: File | null
  onFileChange: (file: File | null) => void
}) {
  const inputId = useId()
  // useState = a variable React watches. true while a file is dragged over the drop zone.
  const [dragging, setDragging] = useState(false)

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault() // stop the browser from opening the file
    setDragging(false)
    onFileChange(event.dataTransfer.files?.[0] ?? null)
  }

  const preview = () => {
    if (file) openDocumentPopup(URL.createObjectURL(file))
  }

  return (
    <ClaimSurface padding="sm" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{slot.label}</p>
        <SlotPill slot={slot} />
      </div>
      {slot.hint && !slot.found && <p className="text-xs text-muted-foreground">{slot.hint}</p>}

      <input
        id={inputId}
        type="file"
        accept={FILE_ACCEPT}
        className="sr-only"
        onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
      />

      {file ? (
        <FileRow
          badge={extensionOf(file.name)}
          name={file.name}
          note={`${formatFileSize(file.size)} · ready to upload`}
          actions={
            <>
              <button type="button" className={iconButton} aria-label="Preview file" onClick={preview}>
                <Eye className="size-3.5" />
              </button>
              <label htmlFor={inputId} className={cn(iconButton, 'cursor-pointer')} aria-label="Replace file">
                <RefreshCw className="size-3.5" />
              </label>
              <button type="button" className={iconButton} aria-label="Remove file" onClick={() => onFileChange(null)}>
                <X className="size-3.5" />
              </button>
            </>
          }
        />
      ) : slot.found ? (
        <FileRow
          badge="DOC"
          name={slot.label}
          note="Attached from policy"
          actions={
            <>
              {slot.downloadUrl && (
                <DocumentPopupLink className={iconButton} href={slot.downloadUrl} aria-label="Open file on the cover">
                  <Eye className="size-3.5" />
                </DocumentPopupLink>
              )}
              <label htmlFor={inputId} className={cn(iconButton, 'cursor-pointer')} aria-label="Upload a different file">
                <RefreshCw className="size-3.5" />
              </label>
            </>
          }
        />
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
            dragging ? 'border-[#C20C0C] bg-red-50' : 'border-border bg-muted/20 hover:border-foreground/30',
          )}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-red-50 text-[#C20C0C]">
            <Upload className="size-4" />
          </span>
          <span className="text-sm font-semibold">
            Drop file or <span className="text-[#C20C0C]">browse</span>
          </span>
          <span className="text-xs text-muted-foreground">PDF, JPG, PNG, HEIC, DOC, DOCX · max 10 MB</span>
        </label>
      )}

      {(slot.templateUrl || slot.exampleUrl) && (
        <div className="flex flex-wrap gap-3 text-xs">
          {slot.templateUrl && (
            <DocumentPopupLink className="inline-flex items-center gap-1 text-[#C20C0C] underline-offset-2 hover:underline" href={slot.templateUrl}>
              <FileUp className="size-3" />
              Download template
            </DocumentPopupLink>
          )}
          {slot.exampleUrl && (
            <DocumentPopupLink className="text-[#C20C0C] underline-offset-2 hover:underline" href={slot.exampleUrl}>
              Download sample
            </DocumentPopupLink>
          )}
        </div>
      )}
    </ClaimSurface>
  )
}

/** Radio-style card for "Yes, I have documents" / "No, not yet". */
function ModeCard({ selected, title, text, onSelect }: { selected: boolean; title: string; text: string; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4 text-left transition',
        selected ? 'border-[#C20C0C] bg-red-50/60 ring-1 ring-[#C20C0C]' : 'border-border bg-background hover:border-foreground/30',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2',
          selected ? 'border-[#C20C0C]' : 'border-border',
        )}
      >
        {selected && <span className="size-2.5 rounded-full bg-[#C20C0C]" />}
      </span>
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
      </span>
    </button>
  )
}

/** One line of "What happens to the checklist". */
function ChecklistLine({
  icon,
  tone,
  title,
  detail,
  badge,
}: {
  icon: ReactNode
  tone: 'dark' | 'red' | 'grey'
  title: string
  detail: string
  badge: ReactNode
}) {
  const toneClass = {
    dark: 'bg-[#0d1220] text-white',
    red: 'bg-red-50 text-[#C20C0C]',
    grey: 'bg-muted text-muted-foreground',
  }[tone]
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background px-3 py-3">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', toneClass)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{detail}</p>
      </div>
      {badge}
    </div>
  )
}

const pillBadge = 'rounded-full border px-2 py-0.5 text-[11px] font-semibold'

type DocumentsStepProps = {
  form: UseFormReturn<ClaimRegisterValues>
  slots: PolicyDocumentSlot[]
  files: Record<string, File | null>
  onFileChange: (key: string, file: File | null) => void
  readiness: DocumentReadiness
  mode: ClaimRegisterValues['document_mode']
  claimTypeName: string
  insurerName: string | null
  claimantEmail: string
}

/** Step 2: pick "have documents" or "not yet", then either upload per slot or read the checklist summary. */
export function DocumentsStep({
  form,
  slots,
  files,
  onFileChange,
  readiness,
  mode,
  claimTypeName,
  insurerName,
  claimantEmail,
}: DocumentsStepProps) {
  const namesOf = (predicate: (slot: PolicyDocumentSlot) => boolean) =>
    slots.filter(predicate).map((slot) => slot.label).join(' · ') || '—'
  const attachedNames = namesOf((slot) => slot.found)
  const requestedNames = namesOf((slot) => !slot.found && slot.key !== 'valuation_report')
  const valuerNames = namesOf((slot) => !slot.found && slot.key === 'valuation_report')

  return (
    <ClaimSurface className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">
            Claim <span className="text-[#C20C0C]">documents</span>
          </h3>
          <p className="text-sm text-muted-foreground">
            Checklist for {claimTypeName ? <span className="font-semibold text-foreground">{claimTypeName}</span> : 'this'} claim
            {insurerName ? ` with ${insurerName}` : ''}. Documents already on the policy are attached automatically.
          </p>
        </div>
        {mode === 'have_documents' && (
          <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            {readiness.ready} of {readiness.total} ready
          </span>
        )}
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Do you have documents now?
        </p>
        <Controller
          control={form.control}
          name="document_mode"
          render={({ field }) => (
            <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
              <ModeCard
                selected={field.value === 'have_documents'}
                title="Yes, I have documents"
                text="Upload what you have now. Anything missing stays pending."
                onSelect={() => field.onChange('have_documents')}
              />
              <ModeCard
                selected={field.value === 'no_documents'}
                title="No, not yet"
                text="Register as Document pending and keep today's notification date."
                onSelect={() => field.onChange('no_documents')}
              />
            </div>
          )}
        />
      </div>

      {mode === 'have_documents' ? (
        <div className="grid gap-3 md:grid-cols-2">
          {slots.map((slot) => (
            <DocumentCard
              key={slot.key}
              slot={slot}
              file={files[slot.key] ?? null}
              onFileChange={(file) => onFileChange(slot.key, file)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl bg-[#0d1220] p-4 text-white">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#C20C0C]">
              <Clock className="size-5" />
            </span>
            <div>
              <p className="font-bold">Claim will be saved as Document pending</p>
              <p className="text-sm text-white/60">Notification date is kept. The TAT clock starts now.</p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              What happens to the checklist
            </p>
            <ChecklistLine
              icon={<Link2 className="size-4" />}
              tone="dark"
              title={`${readiness.attached} attached from policy`}
              detail={attachedNames}
              badge={<span className={cn(pillBadge, 'border-emerald-200 bg-emerald-50 text-emerald-800')}>Done</span>}
            />
            <ChecklistLine
              icon={<Send className="size-4" />}
              tone="red"
              title={`${readiness.requested} requested from the client`}
              detail={requestedNames}
              badge={<span className={cn(pillBadge, 'border-red-200 bg-red-50 text-[#C20C0C]')}>Pending</span>}
            />
            {readiness.valuer > 0 && (
              <ChecklistLine
                icon={<Hourglass className="size-4" />}
                tone="grey"
                title={`${readiness.valuer} from the valuer`}
                detail={valuerNames}
                badge={<span className={cn(pillBadge, 'border-border bg-muted text-muted-foreground')}>Later</span>}
              />
            )}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
            <Mail className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">What happens next.</span>{' '}
              An acknowledgement email goes to <span className="font-semibold">{claimantEmail || 'the claimant'}</span> when you register.
              Missing documents can be requested from the claim page afterwards.
            </p>
          </div>
        </div>
      )}

      {mode === 'have_documents' && readiness.requested > 0 && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="size-3.5" />
          {readiness.requested} still missing. They are saved as pending and can be requested from the claim page.
        </p>
      )}
    </ClaimSurface>
  )
}
