import { RichTextEditor } from '@/components/shared/rich-text-editor'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { Button, ReuseableInput } from '@/dev/core'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizeTemplates,
  readEmailPreview,
  type ClaimDetail,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Banknote,
  Building2,
  Check,
  FileText,
  Mail,
  MailCheck,
  PenLine,
  RefreshCw,
  Send,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { ClaimSurface, claimFieldClass } from '../claim-ui'

const emailSchema = z.object({
  template: z.string().min(1, 'Choose a template'),
  notify_customer: z.boolean(),
  notify_handler: z.boolean(),
  notify_insurer: z.boolean(),
  extra_email: z.string().optional(),
  cc_email: z.string().optional(),
  subject: z.string().optional(),
  body: z.string().optional(),
  offer_amount: z.string().optional(),
})

type EmailValues = z.infer<typeof emailSchema>

type EmailSendPayload = {
  template: string
  to: string[]
  cc: string[]
  subject: string
  body: string
  attachment_ids: number[]
  offer_amount?: string
}

type EmailPreviewPayload = {
  template: string
  offer_amount?: string
}

/** Icon for each template card. Unknown templates get the plain mail icon. */
const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  acknowledgement: MailCheck,
  status_update: RefreshCw,
  document_request: FileText,
  settlement_offer: Banknote,
  custom: PenLine,
  insurer_notification: Building2,
}

/** A recipient toggle: a pill with a tick box. Disabled when there is no address to send to. */
function RecipientChip({
  label,
  checked,
  disabled,
  title,
  onChange,
}: {
  label: string
  checked: boolean
  disabled?: boolean
  title?: string
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      title={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-[#0d1220] bg-[#0d1220] text-white' : 'border-border bg-background hover:bg-muted',
      )}
    >
      <span
        className={cn(
          'flex size-4 items-center justify-center rounded-full',
          checked ? 'bg-[#C20C0C] text-white' : 'border border-border bg-background',
        )}
      >
        {checked && <Check className="size-3" />}
      </span>
      {label}
    </button>
  )
}

/**
 * Pick a template card, check the message, then send.
 * The insurer chip stays off when that insurer has no claims email.
 * A typed address can still be added.
 */
export function ClaimEmail({
  claim,
  preferredTemplate,
  orgContextHeaders,
  onSent,
}: {
  claim: ClaimDetail
  preferredTemplate: string | null
  orgContextHeaders?: Record<string, string>
  onSent: () => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const emptyValues: EmailValues = {
    template: '',
    notify_customer: Boolean(claim.customerEmail),
    notify_handler: false,
    notify_insurer: false,
    extra_email: '',
    cc_email: '',
    subject: '',
    body: '',
    offer_amount: '',
  }
  const form = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: emptyValues,
  })

  const templatesQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.templates,
    config: orgConfig,
  })
  const templates = normalizeTemplates(templatesQuery.data)
  const selectedType = useWatch({ control: form.control, name: 'template' })
  const subject = useWatch({ control: form.control, name: 'subject' })
  const selected = templates.find((template) => template.type === selectedType)
  const appliedHint = useRef<string | null>(null)

  const preview = UseApiMutation<SubmitResponse, EmailPreviewPayload>({
    url: CLAIMS_API.emailPreview(claim.uuid),
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        const next = readEmailPreview(response)
        if (!next) {
          ShowToast.error('Preview did not return a subject and body.')
          return
        }
        form.setValue('subject', next.subject)
        form.setValue('body', next.body)
        if (next.warnings.length) ShowToast.error(next.warnings.join('\n'))
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  /** Choose a template card. Settlement offers wait for an amount, the rest fill in straight away. */
  const chooseTemplate = (type: string) => {
    form.setValue('template', type, { shouldValidate: true })
    if (type !== 'settlement_offer') preview.mutate({ template: type })
  }

  // Another part of the page (document request) can ask for a template to be pre-selected.
  useEffect(() => {
    if (!preferredTemplate || appliedHint.current === preferredTemplate) return
    const match = templates.find((template) => (
      template.type === preferredTemplate || template.type.includes(preferredTemplate)
    ))
    if (!match) return
    appliedHint.current = preferredTemplate
    form.setValue('template', match.type)
    preview.mutate({ template: match.type })
    // preview.mutate is stable enough here; we only react to a new hint or newly loaded templates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredTemplate, templates, form])

  const send = UseApiMutation<SubmitResponse, EmailSendPayload>({
    url: CLAIMS_API.emails(claim.uuid),
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Email sent')
        form.reset(emptyValues)
        onSent()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const buildRecipients = (values: EmailValues): string[] => {
    const to: string[] = []
    if (values.notify_customer && claim.customerEmail) to.push(claim.customerEmail)
    if (values.notify_handler && claim.handlerEmail) to.push(claim.handlerEmail)
    if (values.notify_insurer && claim.insurerClaimsEmail) to.push(claim.insurerClaimsEmail)
    if (values.extra_email?.trim()) to.push(values.extra_email.trim())
    return [...new Set(to)]
  }

  const buildCc = (values: EmailValues): string[] => {
    const cc = values.cc_email?.trim()
    return cc ? [cc] : []
  }

  return (
    <ClaimSurface rounded="3xl" padding="md">
      <form className="grid content-start gap-4" onSubmit={(event) => event.preventDefault()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">
              Customer <span className="text-[#C20C0C]">communication</span>
            </h3>
            <p className="text-sm text-muted-foreground">Send notifications, checklist reminders and claim updates.</p>
          </div>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Mail className="size-4" />
          </span>
        </div>

        <div className="grid gap-2">
          <Label>
            Email template <span className="text-[#C20C0C]">*</span>
          </Label>
          {templatesQuery.isPending && <p className="text-sm text-muted-foreground">Loading templates…</p>}
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {templates.map((template) => {
              const Icon = TEMPLATE_ICONS[template.type] ?? Mail
              const active = template.type === selectedType
              return (
                <button
                  key={template.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => chooseTemplate(template.type)}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition-colors',
                    active
                      ? 'border-[#C20C0C] bg-red-50/60 text-[#C20C0C]'
                      : 'border-border/70 bg-background hover:bg-muted/50',
                  )}
                >
                  <span className={cn('flex size-7 items-center justify-center rounded-lg', active ? 'bg-[#C20C0C] text-white' : 'bg-muted text-muted-foreground')}>
                    <Icon className="size-3.5" />
                  </span>
                  {template.label}
                </button>
              )
            })}
          </div>
          {form.formState.errors.template && (
            <p className="text-xs text-red-600">{form.formState.errors.template.message}</p>
          )}
          {selected?.placeholders?.length ? (
            <p className="text-xs text-muted-foreground">Placeholders: {selected.placeholders.join(', ')}</p>
          ) : null}
        </div>

        {selectedType === 'settlement_offer' && (
          <ReuseableInput
            control={form.control}
            name="offer_amount"
            label="Offer amount"
            className={claimFieldClass}
          />
        )}

        <div className="grid gap-2">
          <Label>Recipients</Label>
          <div className="flex flex-wrap gap-2">
            <Controller
              control={form.control}
              name="notify_customer"
              render={({ field }) => (
                <RecipientChip
                  label={`Claimant${claim.customerEmail ? ` · ${claim.customerEmail}` : ''}`}
                  checked={field.value}
                  disabled={!claim.customerEmail}
                  title={claim.customerEmail ? undefined : 'No email on the claim'}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={form.control}
              name="notify_handler"
              render={({ field }) => (
                <RecipientChip
                  label="Assigned handler"
                  checked={field.value}
                  disabled={!claim.handlerEmail}
                  title={claim.handlerEmail ?? 'No handler email'}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={form.control}
              name="notify_insurer"
              render={({ field }) => (
                <RecipientChip
                  label={`Insurer${claim.insurerName ? ` · ${claim.insurerName}` : ''}`}
                  checked={field.value}
                  disabled={!claim.insurerClaimsEmail}
                  title={claim.insurerClaimsEmail ?? 'This insurer has no claims email. Type an address below instead.'}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ReuseableInput
            control={form.control}
            name="extra_email"
            label="Additional recipient"
            placeholder="name@example.com"
            className={claimFieldClass}
          />
          <ReuseableInput
            control={form.control}
            name="cc_email"
            label="Carbon copy (CC)"
            placeholder="optional@example.com"
            className={claimFieldClass}
          />
        </div>

        <ReuseableInput control={form.control} name="subject" label="Subject" className={claimFieldClass} />

        <div className="grid gap-1.5">
          <Label htmlFor="email-body">Message</Label>
          <Controller
            control={form.control}
            name="body"
            render={({ field }) => (
              <RichTextEditor id="email-body" value={field.value ?? ''} onChange={field.onChange} />
            )}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={preview.isPending || !selectedType}
            onClick={form.handleSubmit((values) => preview.mutate({
              template: values.template,
              offer_amount: values.offer_amount?.trim() || undefined,
            }))}
          >
            {preview.isPending ? 'Previewing…' : 'Preview'}
          </Button>
          <Button
            type="button"
            className="rounded-full bg-[#C20C0C] px-5 hover:bg-[#a00a0a] [&>span]:inline-flex [&>span]:items-center [&>span]:gap-2"
            disabled={send.isPending || !subject}
            onClick={form.handleSubmit((values) => {
              const to = buildRecipients(values)
              if (!to.length) {
                ShowToast.error('Choose at least one recipient.')
                return
              }
              if (!values.subject?.trim() || !values.body?.trim()) {
                ShowToast.error('Pick a template, or enter a subject and message.')
                return
              }
              send.mutate({
                template: values.template,
                to,
                cc: buildCc(values),
                subject: values.subject.trim(),
                body: values.body.trim(),
                attachment_ids: [],
                offer_amount: values.offer_amount?.trim() || undefined,
              })
            })}
          >
            {send.isPending ? 'Sending…' : 'Send email & update log'}
            {!send.isPending && <Send className="size-4" />}
          </Button>
        </div>
      </form>
    </ClaimSurface>
  )
}
