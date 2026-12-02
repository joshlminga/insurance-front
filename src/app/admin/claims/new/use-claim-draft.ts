import { useCallback, useEffect, useRef, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { ClaimRegisterValues } from '../claims-schema'
import { clearDraft, readDraft, writeDraft } from './register-helpers'

const AUTOSAVE_DELAY_MS = 600

/**
 * Keeps the register form in the browser's localStorage while the clerk types.
 * The draft is read when the form is created (see initialRegisterValues) and removed after a successful register.
 * Files are never stored, only the text fields.
 */
export function useClaimDraft(form: UseFormReturn<ClaimRegisterValues>, key: string) {
  // useState = a variable React watches. savedAt feeds the "Draft autosaved 13:52" badge.
  const [savedAt, setSavedAt] = useState<string | null>(() => readDraft(key)?.savedAt ?? null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const save = useCallback(() => {
    const draft = writeDraft(key, form.getValues())
    if (draft) setSavedAt(draft.savedAt)
  }, [form, key])

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    clearDraft(key)
    setSavedAt(null)
  }, [key])

  useEffect(() => {
    // The callback runs on every change. info.name is only set when a field changed, not on form.reset().
    const subscription = form.watch((_values, info) => {
      if (!info.name) return
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(save, AUTOSAVE_DELAY_MS)
    })
    return () => {
      subscription.unsubscribe()
      if (timer.current) clearTimeout(timer.current)
    }
  }, [form, save])

  return { savedAt, save, clear }
}
