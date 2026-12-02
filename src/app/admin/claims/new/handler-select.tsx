import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { HandlerOption } from '@/utils/claims'
import { handlerInitials } from './register-helpers'

type HandlerSelectProps = {
  label: string
  /** The chosen handler id, or '' when nothing is chosen. */
  value: string
  onChange: (id: string) => void
  handlers: HandlerOption[]
  /** The signed-in user's id: that row gets a "Me" badge. */
  currentUserId?: number
  /** Shows "N open claims in queue" under the box. */
  showQueue?: boolean
  error?: string
  required?: boolean
}

/** Dropdown of people in this organisation: initials avatar, name, and a "Me" badge for the clerk. */
export function HandlerSelect({
  label,
  value,
  onChange,
  handlers,
  currentUserId,
  showQueue = false,
  error,
  required = false,
}: HandlerSelectProps) {
  const selected = handlers.find((handler) => handler.id === value)

  return (
    <div className="flex flex-col gap-1.5">
      <Label>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          className={cn('h-10 w-full rounded-xl border-border/70 bg-background', error && 'border-red-400')}
          aria-label={label}
        >
          <SelectValue placeholder="Select a person" />
        </SelectTrigger>
        <SelectContent>
          {handlers.map((handler) => (
            <SelectItem key={handler.id} value={handler.id}>
              <span className="inline-flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-[#0d1220] text-[10px] font-bold text-white">
                  {handlerInitials(handler.name)}
                </span>
                {handler.name}
                {String(currentUserId ?? '') === handler.id && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">Me</span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : showQueue && selected ? (
        <p className="text-xs text-muted-foreground">
          {selected.openClaims} open {selected.openClaims === 1 ? 'claim' : 'claims'} in queue
        </p>
      ) : null}
    </div>
  )
}
