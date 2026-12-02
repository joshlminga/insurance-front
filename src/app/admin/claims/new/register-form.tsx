import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button, ReuseableInput } from '@/dev/core'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import { UseAuth } from '@/stores/auth-store'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  lossDateBounds,
  normalizeClaimTypes,
  normalizeHandlers,
  normalizePolicy,
  readCreatedClaim,
  readCreatedTypeId,
  slotsForClaimType,
  todayInNairobi,
  type PolicySnapshot,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { claimFieldClass } from '../claim-ui'
import {
  claimTypeSchema,
  makeClaimRegisterSchema,
  type ClaimRegisterValues,
  type ClaimTypeValues,
} from '../claims-schema'
import { ClaimSummaryCard } from './claim-summary-card'
import { DetailsStep } from './details-step'
import { DocumentsStep } from './documents-step'
import { PolicySnapshotCard } from './policy-snapshot-card'
import {
  buildClaimFormData,
  countMissingRequired,
  documentReadiness,
  draftKey,
  initialRegisterValues,
} from './register-helpers'
import { RegisterFooter } from './register-footer'
import { RegisterHero, type RegisterStep } from './register-hero'
import { useClaimDraft } from './use-claim-draft'

/** The fields checked before the clerk may move on to the documents step. */
const DETAILS_FIELDS: (keyof ClaimRegisterValues)[] = [
  'vehicle_id',
  'claimant_name',
  'claimant_email',
  'claimant_phone',
  'reported_by_user_id',
  'handler_id',
  'category',
  'claim_type_id',
  'tat_days',
  'claimed_amount',
  'loss_date',
  'notified_to_organization_date',
  'notified_to_insurer_date',
  'note',
]

/**
 * Register a claim: step 1 details, step 2 documents, then submit.
 * react-hook-form holds the fields (like $_POST). zodResolver runs the checks in claims-schema before submit.
 * Files sit in component state and go out as FormData, same as organization logo upload.
 * What the clerk typed is also kept in the browser as a draft (see use-claim-draft).
 */
export function ClaimRegisterForm({
  policy,
  orgContextHeaders,
  onBack,
  onCreated,
}: {
  policy: PolicySnapshot
  /** Super-admin location header so create/types/handlers stay in the same org. */
  orgContextHeaders?: Record<string, string>
  onBack: () => void
  onCreated: (result: { claimNumber: string; uuid: string | null }) => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const locationId = orgContextHeaders?.['X-Organization-Location-Id'] ?? null
  const { user } = UseAuth()
  const [step, setStep] = useState<RegisterStep>('details')
  const [showNewType, setShowNewType] = useState(false)
  const [files, setFiles] = useState<Record<string, File | null>>({})

  const storageKey = draftKey({
    locationId,
    certificateId: policy.certificateId,
    vehicleId: policy.selectedVehicleId,
  })

  const schema = useMemo(
    () => makeClaimRegisterSchema({ issuedDate: policy.issuedDate, expiryDate: policy.expiryDate }),
    [policy.issuedDate, policy.expiryDate],
  )

  const form = useForm<ClaimRegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: initialRegisterValues(policy, user?.id, storageKey),
  })
  const draft = useClaimDraft(form, storageKey)

  const typeForm = useForm<ClaimTypeValues>({
    resolver: zodResolver(claimTypeSchema),
    defaultValues: { name: '', default_tat_days: '14' },
  })

  const typesQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.types,
    queryKey: ['claims/types', locationId],
    config: orgConfig,
  })
  const types = normalizeClaimTypes(typesQuery.data)

  const handlersQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.handlers,
    queryKey: ['claims/handlers', locationId],
    config: orgConfig,
  })
  const handlers = normalizeHandlers(handlersQuery.data)

  const values = useWatch({ control: form.control }) as ClaimRegisterValues
  const selectedType = types.find((type) => type.id === values.claim_type_id)
  const handlerName = handlers.find((handler) => handler.id === values.handler_id)?.name ?? null

  // Ask the API for the checklist of the chosen claim type, so Required / Optional come from the server.
  // keepPreviousData: the old checklist stays on screen while the new one loads.
  const typedPolicyQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.policy(policy.certificateId),
    queryKey: ['claims/policy-docs', policy.certificateId, values.vehicle_id, values.claim_type_id, locationId],
    params: {
      registration: policy.registration || undefined,
      vehicle_id: values.vehicle_id || undefined,
      claim_type_id: values.claim_type_id || undefined,
    },
    config: orgConfig,
    queryOptions: { enabled: Boolean(values.claim_type_id), placeholderData: keepPreviousData },
  })
  const typedDocuments = typedPolicyQuery.data ? normalizePolicy(typedPolicyQuery.data)?.documents : undefined
  const slots = slotsForClaimType(
    typedDocuments?.length ? typedDocuments : policy.documents,
    selectedType?.name ?? '',
    values.claim_type_id || null,
  )
  const readiness = documentReadiness(slots, files, values.document_mode)
  const missingCount = countMissingRequired(values)
  const canContinue = lossDateBounds({
    issuedDate: policy.issuedDate,
    expiryDate: policy.expiryDate,
    today: todayInNairobi(),
  }) !== null

  /** Picking a claim type also fills that type's default TAT (the clerk can still change it). */
  const selectType = (id: string, defaultTatDays: number) => {
    form.setValue('claim_type_id', id, { shouldValidate: true, shouldDirty: true })
    form.setValue('tat_days', String(defaultTatDays), { shouldValidate: true, shouldDirty: true })
  }

  const createType = UseApiMutation<SubmitResponse, { name: string; default_tat_days: number }>({
    url: CLAIMS_API.types,
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: async (response, newType) => {
        ShowToast.success(response.message || 'Claim type added')
        const createdId = readCreatedTypeId(response)
        await typesQuery.refetch()
        if (createdId) {
          selectType(createdId, newType.default_tat_days)
        }
        typeForm.reset({ name: '', default_tat_days: '14' })
        setShowNewType(false)
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const registerClaim = UseApiMutation<SubmitResponse, FormData>({
    url: CLAIMS_API.claims,
    method: EMETHODS.POST,
    config: {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(orgContextHeaders ?? {}),
      },
    },
    mutationOptions: {
      onSuccess: (response) => {
        const created = readCreatedClaim(response)
        ShowToast.success(response.message || 'Claim registered')
        draft.clear()
        onCreated({
          claimNumber: created.claimNumber || 'Claim saved',
          uuid: created.uuid,
        })
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  // Missing documents are allowed: the API saves the claim as Document pending.
  const onSubmit = (submitted: ClaimRegisterValues) => {
    registerClaim.mutate(buildClaimFormData(submitted, policy.certificateId, files))
  }

  /** Validate the details first, then show the documents step. */
  const continueToDocuments = async () => {
    const ok = await form.trigger(DETAILS_FIELDS)
    if (ok) {
      setStep('documents')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const submit = form.handleSubmit(onSubmit, () => {
    // Something in step 1 became invalid (for example a date): send the clerk back to fix it.
    ShowToast.error('Fix the highlighted fields')
    setStep('details')
  })

  const saveDraft = () => {
    draft.save()
    ShowToast.success('Draft saved on this computer')
  }

  return (
    <div className="flex flex-col gap-5">
      <RegisterHero
        policy={policy}
        step={step}
        isSubmitting={registerClaim.isPending}
        savedAt={draft.savedAt}
        onBackToSearch={onBack}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <form className="min-w-0 lg:col-span-2" onSubmit={(event) => event.preventDefault()} noValidate>
          {step === 'details' ? (
            <DetailsStep
              form={form}
              policy={policy}
              types={types}
              handlers={handlers}
              currentUserId={user?.id}
              onSelectType={(type) => selectType(type.id, type.defaultTatDays)}
              onAddType={() => setShowNewType(true)}
            />
          ) : (
            <DocumentsStep
              form={form}
              slots={slots}
              files={files}
              onFileChange={(key, file) => setFiles((current) => ({ ...current, [key]: file }))}
              readiness={readiness}
              mode={values.document_mode}
              claimTypeName={selectedType?.name ?? ''}
              insurerName={policy.insurerName}
              claimantEmail={values.claimant_email}
            />
          )}
        </form>

        <div className="flex flex-col gap-5">
          <PolicySnapshotCard policy={policy} />
          <ClaimSummaryCard
            policy={policy}
            values={values}
            type={selectedType}
            handlerName={handlerName}
            onEdit={step === 'documents' ? () => setStep('details') : undefined}
          />
        </div>
      </div>

      <RegisterFooter
        step={step}
        missingCount={missingCount}
        readiness={readiness}
        mode={values.document_mode}
        canContinue={canContinue}
        isSubmitting={registerClaim.isPending}
        onBack={step === 'details' ? onBack : () => setStep('details')}
        onSaveDraft={saveDraft}
        onContinue={() => void continueToDocuments()}
        onSubmit={() => void submit()}
      />

      {/* Add claim type popup — keeps the main page clean */}
      <Dialog open={showNewType} onOpenChange={setShowNewType}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add claim type</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <ReuseableInput
              control={typeForm.control}
              name="name"
              label="New type name"
              className={claimFieldClass}
              required
            />
            <ReuseableInput
              control={typeForm.control}
              name="default_tat_days"
              label="TAT days"
              type="number"
              min="1"
              className={claimFieldClass}
              required
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowNewType(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={createType.isPending}
                onClick={typeForm.handleSubmit((typeValues) => {
                  createType.mutate({
                    name: typeValues.name.trim(),
                    default_tat_days: Number(typeValues.default_tat_days),
                  })
                })}
              >
                {createType.isPending ? 'Saving…' : 'Save type'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
