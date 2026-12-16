import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { emailLogCounts, formatClaimDateTime, humanizeStatus, type ClaimEmailLog } from '@/utils/claims'
import { EROUTES } from '@/utils/enums'
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClaimSurface } from '../claim-ui'
import { handlerInitials } from '../new/register-helpers'

function Counter({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
      <p className={cn('text-2xl font-bold', tone)}>{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
    </div>
  )
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'failed') return <AlertCircle className="size-4 text-red-600" />
  if (status === 'queued') return <Clock className="size-4 text-amber-600" />
  return <CheckCircle2 className="size-4 text-emerald-600" />
}

/**
 * Shows a saved email body safely. The API strips most tags but keeps attributes,
 * so the HTML goes into a sandboxed iframe (no scripts, no top-level navigation)
 * instead of being injected into the page.
 */
function EmailBody({ html }: { html: string }) {
  const doc = `<style>body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;margin:12px;color:#111}</style>${html}`
  return <iframe title="Email copy" sandbox="" srcDoc={doc} className="h-64 w-full rounded-lg border border-border/60 bg-white" />
}

/** "Sent emails log": counters, then one row per email, newest first, with a "View copy" dialog. */
export function EmailLogCard({
  logs,
  insurerEmailMissing,
  insurerName,
}: {
  logs: ClaimEmailLog[]
  insurerEmailMissing: boolean
  insurerName: string | null
}) {
  const [viewing, setViewing] = useState<ClaimEmailLog | null>(null)
  const counts = emailLogCounts(logs)
  const newestFirst = [...logs].sort((a, b) => new Date(b.at ?? 0).getTime() - new Date(a.at ?? 0).getTime())

  return (
    <ClaimSurface rounded="3xl" padding="md" className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">
            Sent emails <span className="text-[#C20C0C]">log</span>
          </h3>
          <p className="text-sm text-muted-foreground">Automated and manual dispatches, newest first.</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Send className="size-4" />
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Counter label="Delivered" value={counts.delivered} />
        <Counter label="Queued" value={counts.queued} />
        <Counter label="Failed" value={counts.failed} tone={counts.failed > 0 ? 'text-red-600' : undefined} />
      </div>

      {newestFirst.length === 0 && <p className="text-sm text-muted-foreground">No emails sent yet.</p>}

      <ul className="flex flex-col gap-2">
        {newestFirst.map((log) => (
          <li key={log.id} className="rounded-xl border border-border/50 bg-background/60 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                <StatusIcon status={log.status} />
                <span className="truncate">{log.subject}</span>
              </p>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {log.isAuto ? 'Auto' : 'Manual'}
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">To: {log.recipients || '—'}</p>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[9px] font-bold text-foreground">
                  {log.senderName ? handlerInitials(log.senderName) : 'AU'}
                </span>
                {humanizeStatus(log.status)} · {formatClaimDateTime(log.at)}
                {log.senderName ? ` · ${log.senderName}` : ''}
              </span>
              <button type="button" className="font-semibold text-[#C20C0C] hover:underline" onClick={() => setViewing(log)}>
                View copy
              </button>
            </div>
          </li>
        ))}
      </ul>

      {insurerEmailMissing && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-900">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <p>
            <span className="font-semibold">Insurer contact missing{insurerName ? ` for ${insurerName}` : ''}.</span>{' '}
            Add a claims email in{' '}
            <Link to={EROUTES.CLAIMS_SETTINGS} className="font-semibold underline">Claims settings</Link>{' '}
            to email the insurer from here.
          </p>
        </div>
      )}

      <Dialog open={viewing !== null} onOpenChange={(open) => { if (!open) setViewing(null) }}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{viewing?.subject ?? 'Email'}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid gap-2 text-sm">
              <p className="text-xs text-muted-foreground">
                To: {viewing.recipients || '—'}
                {viewing.cc.length > 0 && ` · CC: ${viewing.cc.join(', ')}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {humanizeStatus(viewing.status)} · {formatClaimDateTime(viewing.at)}
              </p>
              {viewing.body ? <EmailBody html={viewing.body} /> : (
                <p className="text-muted-foreground">No message body was saved.</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </ClaimSurface>
  )
}
