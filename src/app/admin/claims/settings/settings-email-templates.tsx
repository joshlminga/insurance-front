import { RichTextEditor } from '@/components/shared/rich-text-editor'
import { Button } from '@/components/ui/button'
import { UseApiMutation } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIM_MERGE_FIELD_GROUPS,
  CLAIM_TEMPLATE_META,
  CLAIMS_API,
  type ClaimEmailTemplate,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import type { Editor } from '@tiptap/react'
import {
  ArrowRight,
  Bell,
  Building2,
  Code2,
  FileCheck2,
  FileText,
  HandCoins,
  Mail,
  PenLine,
  RotateCcw,
  Send,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { ClaimSurface } from '../claim-ui'

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  acknowledgement: FileCheck2,
  status_update: Bell,
  document_request: FileText,
  settlement_offer: HandCoins,
  custom: PenLine,
  insurer_notification: Building2,
}

type Field = 'subject' | 'body'

/** Wraps each {{merge_field}} in a red chip so the preview shows what the API will fill in. */
function highlightMergeFields(html: string): string {
  return html.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, '<span class="merge">{{$1}}</span>')
}

/** The body is staff-written HTML; a sandboxed iframe shows it without running anything inside it. */
function previewDocument(body: string): string {
  return `<!doctype html><html><head><style>
    body{font-family:Manrope,ui-sans-serif,system-ui,sans-serif;font-size:14px;line-height:1.7;color:#0f172a;margin:16px}
    a{color:#C20C0C}.merge{font-family:ui-monospace,monospace;font-size:13px;color:#C20C0C;background:#fef2f2;border-radius:6px;padding:1px 6px}
  </style></head><body>${highlightMergeFields(body)}</body></html>`
}

/** "Email templates" tab: pick a message on the left, edit its subject and body on the right. */
export function SettingsEmailTemplates({
  templates,
  isLoading,
  orgContextHeaders,
  onSaved,
}: {
  templates: ClaimEmailTemplate[]
  isLoading: boolean
  orgContextHeaders?: Record<string, string>
  onSaved: () => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const [selectedType, setSelectedType] = useState('')
  const selected = templates.find((template) => template.type === selectedType) ?? templates[0] ?? null

  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [lastField, setLastField] = useState<Field>('body')
  const subjectRef = useRef<HTMLInputElement>(null)
  const editorRef = useRef<Editor | null>(null)

  // Load the saved wording when a different template is picked (or the list first arrives).
  // Refetches of the same template after saving must not wipe edits mid-typing.
  const [loadedType, setLoadedType] = useState<string | null>(null)
  if (selected && selected.type !== loadedType) {
    setLoadedType(selected.type)
    setSubject(selected.subject)
    setBody(selected.body)
  }

  const applyTemplatePayload = (payload: unknown) => {
    if (!payload || typeof payload !== 'object') return
    const record = payload as Record<string, unknown>
    if (typeof record.subject === 'string') setSubject(record.subject)
    if (typeof record.body === 'string') setBody(record.body)
  }

  const save = UseApiMutation<SubmitResponse, { type: string; subject: string; body: string }>({
    url: (variables) => CLAIMS_API.template(variables.type),
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Template saved')
        onSaved()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const reset = UseApiMutation<SubmitResponse, { type: string }>({
    url: (variables) => CLAIMS_API.template(variables.type),
    method: EMETHODS.DELETE,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Template reset to default')
        applyTemplatePayload(response.data)
        // Force the editor to re-sync if the list refetch returns the same type.
        setLoadedType(null)
        onSaved()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const sendTest = UseApiMutation<SubmitResponse, { type: string; subject: string; body: string }>({
    url: (variables) => CLAIMS_API.templateTest(variables.type),
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Test email queued')
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const insertMergeField = (key: string) => {
    const token = `{{${key}}}`
    if (mode === 'preview') setMode('edit')

    if (lastField === 'subject') {
      const input = subjectRef.current
      const start = input?.selectionStart ?? subject.length
      const end = input?.selectionEnd ?? subject.length
      setSubject(subject.slice(0, start) + token + subject.slice(end))
      requestAnimationFrame(() => {
        input?.focus()
        input?.setSelectionRange(start + token.length, start + token.length)
      })
      return
    }

    editorRef.current?.chain().focus().insertContent(token).run()
  }

  const placeholders = selected?.placeholders.length ? selected.placeholders : null
  const mergeGroups = placeholders ? [{ label: 'Available', fields: placeholders }] : CLAIM_MERGE_FIELD_GROUPS
  const meta = selected ? CLAIM_TEMPLATE_META[selected.type] : undefined
  const isDirty = Boolean(selected) && (subject !== selected?.subject || body !== selected?.body)
  const canSave = Boolean(selected) && subject.trim() !== '' && body.trim() !== '' && isDirty && !save.isPending
  const canReset = Boolean(selected) && (selected.isOverride || isDirty) && !reset.isPending && !save.isPending
  const canSendTest = Boolean(selected)
    && subject.trim() !== ''
    && body.trim() !== ''
    && !sendTest.isPending
    && !save.isPending
    && !reset.isPending

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <ClaimSurface rounded="3xl" className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold tracking-tight">Templates</h3>
              <p className="text-sm text-muted-foreground">Pick a message to customise.</p>
            </div>
            <span className="flex size-10 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
              <Mail className="size-4" />
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-16 animate-pulse rounded-2xl bg-muted/50" />)
            ) : (
              templates.map((template) => {
                const active = template.type === selected?.type
                const Icon = TEMPLATE_ICONS[template.type] ?? Mail
                const info = CLAIM_TEMPLATE_META[template.type]
                return (
                  <button
                    key={template.type}
                    type="button"
                    onClick={() => setSelectedType(template.type)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border-2 px-3 py-3 text-left transition-colors',
                      active ? 'border-[#C20C0C] bg-red-50/60' : 'border-transparent hover:bg-muted/40',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl',
                        active ? 'bg-[#0d1220] text-white' : 'border border-border/60 bg-muted/50',
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{template.label}</span>
                      {info ? (
                        <span className="block truncate text-sm text-muted-foreground">
                          {info.trigger} · {info.recipient}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-3 py-0.5 text-sm font-medium',
                        template.isOverride ? 'border-red-200 bg-red-50 text-[#C20C0C]' : 'border-border/60 bg-muted/50 text-muted-foreground',
                      )}
                    >
                      {template.isOverride ? 'Custom' : 'Default'}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </ClaimSurface>

        <ClaimSurface rounded="3xl" className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold tracking-tight">
                Merge <span className="text-[#C20C0C]">fields</span>
              </h3>
              <p className="text-sm text-muted-foreground">Click to insert at cursor.</p>
            </div>
            <span className="flex size-10 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
              <Code2 className="size-4" />
            </span>
          </div>
          {mergeGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{group.label}</p>
              <div className="flex flex-wrap gap-2">
                {group.fields.map((field) => (
                  <button
                    key={field}
                    type="button"
                    // Keep focus (and the cursor) in the subject or body while clicking.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => insertMergeField(field)}
                    disabled={!selected}
                    className="rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1 font-mono text-xs hover:border-[#C20C0C]/40 hover:bg-red-50 hover:text-[#C20C0C]"
                  >
                    {`{{${field}}}`}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </ClaimSurface>
      </div>

      <ClaimSurface rounded="3xl" padding="lg">
        {!selected ? (
          <p className="text-sm text-muted-foreground">{isLoading ? 'Loading templates…' : 'No email templates found.'}</p>
        ) : (
          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              if (!canSave) return
              save.mutate({ type: selected.type, subject: subject.trim(), body })
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-2xl font-bold tracking-tight">
                  {selected.label.split(' ').slice(0, -1).join(' ')}{' '}
                  <span className="text-[#C20C0C]">{selected.label.split(' ').slice(-1)}</span>
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {meta ? `Sent on: ${meta.trigger.toLowerCase()}. ` : ''}Your changes override the system default.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className={cn('rounded-full', mode === 'edit' && 'border-[#0d1220] bg-[#0d1220] text-white hover:bg-[#0d1220]/90 hover:text-white')}
                  onClick={() => setMode('edit')}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={cn('rounded-full', mode === 'preview' && 'border-[#0d1220] bg-[#0d1220] text-white hover:bg-[#0d1220]/90 hover:text-white')}
                  onClick={() => setMode('preview')}
                >
                  Preview
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {meta ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0d1220] px-3 py-1 text-sm font-semibold text-white">
                    <Zap className="size-3.5" />
                    Trigger: {meta.trigger}
                  </span>
                  <span className="rounded-full border border-border/70 px-3 py-1 text-sm font-medium">To: {meta.recipient}</span>
                </>
              ) : null}
              <span
                className={cn(
                  'rounded-full border px-3 py-1 text-sm font-medium',
                  selected.isOverride ? 'border-red-200 bg-red-50 text-[#C20C0C]' : 'border-border/70 text-muted-foreground',
                )}
              >
                {selected.isOverride ? 'Custom override' : 'System default'}
              </span>
            </div>

            {mode === 'edit' ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="template-subject" className="text-sm font-semibold">
                    Subject <span className="text-[#C20C0C]">*</span>
                  </label>
                  <input
                    id="template-subject"
                    ref={subjectRef}
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    onFocus={() => setLastField('subject')}
                    className="h-12 w-full rounded-xl border border-border/70 bg-background px-4 text-sm outline-none transition focus:border-[#C20C0C] focus:ring-4 focus:ring-[#C20C0C]/10"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="template-body" className="text-sm font-semibold">Body</label>
                    <span className="text-xs text-muted-foreground">Merge fields are filled in when the email is sent</span>
                  </div>
                  <RichTextEditor
                    id="template-body"
                    value={body}
                    onChange={setBody}
                    toolbarHint="Merge fields shown in red"
                    onReady={(editor) => {
                      editorRef.current = editor
                    }}
                    onFocus={() => setLastField('body')}
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-sm">
                  <span className="text-muted-foreground">Subject: </span>
                  <span className="font-semibold">
                    {subject.split(/(\{\{\s*[a-z0-9_]+\s*\}\})/gi).map((part, index) => (
                      /^\{\{/.test(part)
                        ? <span key={index} className="rounded-md bg-red-50 px-1.5 font-mono text-[13px] text-[#C20C0C]">{part}</span>
                        : <span key={index}>{part}</span>
                    ))}
                  </span>
                </div>
                <iframe
                  title="Email body preview"
                  sandbox=""
                  srcDoc={previewDocument(body)}
                  className="h-[420px] w-full rounded-xl border border-border/70 bg-white"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  disabled={!canReset}
                  title={selected.isOverride || isDirty ? 'Restore the system default wording' : 'Already on the system default'}
                  onClick={() => {
                    if (!selected || !canReset) return
                    if (selected.isOverride) {
                      if (!window.confirm('Remove your custom wording and restore the system default?')) return
                      reset.mutate({ type: selected.type })
                      return
                    }
                    setSubject(selected.subject)
                    setBody(selected.body)
                  }}
                >
                  <RotateCcw className="size-4" />
                  {reset.isPending ? 'Resetting…' : 'Reset to default'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  disabled={!canSendTest}
                  title="Queue this template to your login email with sample claim values"
                  onClick={() => {
                    if (!selected || !canSendTest) return
                    sendTest.mutate({
                      type: selected.type,
                      subject: subject.trim(),
                      body,
                    })
                  }}
                >
                  <Send className="size-4" />
                  {sendTest.isPending ? 'Sending…' : 'Send test to me'}
                </Button>
                {isDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      setSubject(selected.subject)
                      setBody(selected.body)
                    }}
                  >
                    Discard
                  </Button>
                ) : null}
              </div>
              <Button type="submit" className="rounded-full bg-[#C20C0C] pl-6 pr-2 hover:bg-[#C20C0C]/90" disabled={!canSave}>
                {save.isPending ? 'Saving…' : 'Save override'}
                <span className="ml-2 flex size-7 items-center justify-center rounded-full bg-white/15">
                  <ArrowRight className="size-4" />
                </span>
              </Button>
            </div>
          </form>
        )}
      </ClaimSurface>
    </div>
  )
}
