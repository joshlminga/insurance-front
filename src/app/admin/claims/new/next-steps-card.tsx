import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatClaimTime, type RegisteredClaim } from '@/utils/claims'
import { claimsDetailPath } from '@/utils/enums'
import { Building2, CheckCircle2, FileText, Mail, Send, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ClaimSurface } from '../claim-ui'

type StepRowProps = {
  icon: ReactNode
  /** Dark square = already done, light square = still open. */
  done: boolean
  title: string
  detail: string
  /** What sits on the right: a pill or a button. */
  action: ReactNode
}

function StepRow({ icon, done, title, detail, action }: StepRowProps) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-border/40 py-4 last:border-b-0">
      <div className="flex min-w-0 items-center gap-4">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            done ? 'bg-[#0d1220] text-white' : 'bg-red-50 text-[#C20C0C]',
          )}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs text-muted-foreground break-words">{detail}</p>
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </li>
  )
}

const pillClass = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold'
const outlineButton = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-full border-red-200 text-[#C20C0C] hover:bg-red-50')

/** "Sent" (dark tick) once the mail went out, "Queued" while it waits, "Failed" in red. */
function EmailStatus({ status }: { status: string | null }) {
  if (status === 'failed') {
    return <span className={cn(pillClass, 'bg-red-100 text-red-800')}>Failed</span>
  }
  const sent = status === 'sent'
  return (
    <span className={cn(pillClass, 'text-foreground')}>
      <CheckCircle2 className="size-4" />
      {sent ? 'Sent' : 'Queued'}
    </span>
  )
}

/** "What happens next": what the system already did, and what is still open on this claim. */
export function NextStepsCard({ claim }: { claim: RegisteredClaim }) {
  const detailLink = claim.uuid ? claimsDetailPath(claim.uuid) : null
  const insurer = claim.insurerName ?? 'the insurer'
  const ack = claim.acknowledgement
  const pending = claim.pendingDocuments

  const openClaim = (label: string) => detailLink ? (
    <Link to={detailLink} className={outlineButton}>{label}</Link>
  ) : null

  return (
    <ClaimSurface rounded="3xl" padding="md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">
            What happens <span className="text-[#C20C0C]">next</span>
          </h3>
          <p className="text-sm text-muted-foreground">Already done for you, and what's still open on this claim.</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Zap className="size-4" />
        </span>
      </div>

      <ul className="mt-2">
        <StepRow
          done
          icon={<Mail className="size-4" />}
          title="Acknowledgement & checklist emailed to claimant"
          detail={
            ack
              ? [ack.to ?? claim.claimantEmail, ack.subject ? `"${ack.subject}"` : null, ack.sentAt ? formatClaimTime(ack.sentAt) : null]
                .filter(Boolean)
                .join(' · ')
              : claim.claimantEmail ?? 'No claimant email on file'
          }
          action={<EmailStatus status={ack?.status ?? null} />}
        />

        {/* The API does not email the insurer on register, so this row is honest about it. */}
        <StepRow
          done={false}
          icon={<Building2 className="size-4" />}
          title={`Claim notice to ${insurer}`}
          detail={
            claim.insurerEmail
              ? `${claim.insurerEmail} · not sent yet`
              : `No claims email set for ${insurer}. Add one in Claims settings.`
          }
          action={claim.insurerEmail ? openClaim('Send to insurer') : <span className={cn(pillClass, 'bg-amber-100 text-amber-900')}>No email</span>}
        />

        <StepRow
          done={pending.length === 0}
          icon={<FileText className="size-4" />}
          title={
            pending.length === 0
              ? 'All documents received'
              : `${pending.length} ${pending.length === 1 ? 'document' : 'documents'} still needed`
          }
          detail={
            pending.length === 0
              ? `${claim.documents.received} of ${claim.documents.total} on file`
              : pending.join(' · ')
          }
          action={
            pending.length === 0
              ? <EmailStatus status="sent" />
              : <span className={cn(pillClass, 'border border-red-200 bg-red-50 text-[#C20C0C]')}>Pending</span>
          }
        />

        <StepRow
          done={false}
          icon={<Send className="size-4" />}
          title="Submit to the insurer"
          detail={pending.length === 0 ? 'Ready to send to the insurer.' : 'Next step once the mandatory documents are in.'}
          action={openClaim('Open claim')}
        />
      </ul>
    </ClaimSurface>
  )
}
