import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ClaimRegisterValues } from '../claims-schema'
import type { DocumentReadiness } from './register-helpers'
import type { RegisterStep } from './register-hero'

type RegisterFooterProps = {
  step: RegisterStep
  /** Required details fields still empty (step 1). */
  missingCount: number
  readiness: DocumentReadiness
  mode: ClaimRegisterValues['document_mode']
  /** False when the cover blocks claims (no valid loss window). */
  canContinue: boolean
  isSubmitting: boolean
  onBack: () => void
  onSaveDraft: () => void
  onContinue: () => void
  onSubmit: () => void
}

const redButton = 'rounded-full bg-[#C20C0C] px-5 hover:bg-[#C20C0C]/90'

/** The bar pinned to the bottom of the screen: back, a status line, Save draft and the main action. */
export function RegisterFooter({
  step,
  missingCount,
  readiness,
  mode,
  canContinue,
  isSubmitting,
  onBack,
  onSaveDraft,
  onContinue,
  onSubmit,
}: RegisterFooterProps) {
  let status: ReactNode
  if (step === 'details') {
    status = missingCount === 0
      ? <span className="text-emerald-700">All required fields filled</span>
      : (
        <>
          <span className="font-bold text-[#C20C0C]">{missingCount} {missingCount === 1 ? 'field' : 'fields'}</span> left to complete
        </>
      )
  } else if (mode === 'have_documents') {
    status = (
      <>
        <span className="font-bold text-foreground">{readiness.ready} of {readiness.total}</span> ready
        {readiness.requested > 0 && ` · ${readiness.requested} will be requested from the client`}
      </>
    )
  } else {
    status = (
      <>
        Registers as <span className="font-bold text-[#C20C0C]">Document pending</span>
      </>
    )
  }

  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 shadow-lg">
      <Button type="button" variant="outline" className="rounded-full" onClick={onBack}>
        <ArrowLeft className="size-4" />
        {step === 'details' ? 'Back to search' : 'Back to details'}
      </Button>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className="text-sm text-muted-foreground">{status}</p>
        <Button type="button" variant="outline" className="rounded-full" onClick={onSaveDraft}>
          Save draft
        </Button>
        {step === 'details' ? (
          <Button type="button" className={redButton} disabled={!canContinue} onClick={onContinue}>
            Continue to documents
            <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button type="button" className={redButton} disabled={isSubmitting} onClick={onSubmit}>
            {isSubmitting ? 'Saving…' : 'Register claim'}
            {!isSubmitting && <Check className="size-4" />}
          </Button>
        )}
      </div>
    </div>
  )
}
