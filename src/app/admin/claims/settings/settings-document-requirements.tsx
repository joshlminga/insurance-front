import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ReuseableInput } from '@/dev/core'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import { cn } from '@/lib/utils'
import type { SubmitResponse } from '@/types/types'
import {
  CLAIMS_API,
  normalizeClaimTypes,
  normalizeRequirements,
  type ClaimDocumentRequirement,
  type ClaimSettingsInsurer,
} from '@/utils/claims'
import { EMETHODS } from '@/utils/constatnts'
import { extractErrorMessage } from '@/utils/helpers'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { Copy, FileText, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ClaimSurface, DocumentPopupLink, claimFieldClass } from '../claim-ui'
import { requirementSchema, type RequirementValues } from '../claims-schema'
import { InsurerAvatar } from './settings-insurer-list'

const ALL_LOSSES = 'all'

const EMPTY_REQUIREMENT: RequirementValues = {
  label: '',
  description: '',
  is_mandatory: true,
  allows_multiple: false,
  applicable_claim_type_ids: [],
}

/** "Document requirements" tab: the checklist of documents a new motor claim with this insurer expects. */
export function SettingsDocumentRequirements({
  insurer,
  orgContextHeaders,
  onChanged,
}: {
  insurer: ClaimSettingsInsurer | null
  orgContextHeaders?: Record<string, string>
  onChanged: () => void
}) {
  const orgConfig = orgContextHeaders ? { headers: orgContextHeaders } : undefined
  const insurerId = insurer?.id ?? ''

  const requirementsQuery = UseApiQuery<SubmitResponse>({
    url: CLAIMS_API.requirements,
    params: { insurer_organization_id: insurerId || undefined },
    config: orgConfig,
    queryOptions: { enabled: Boolean(insurerId) },
  })
  const typesQuery = UseApiQuery<SubmitResponse>({ url: CLAIMS_API.types, config: orgConfig })
  const requirements = normalizeRequirements(requirementsQuery.data)
  const types = normalizeClaimTypes(typesQuery.data)
  const typeNames = new Map(types.map((type) => [type.id, type.name]))

  const [lossFilter, setLossFilter] = useState(ALL_LOSSES)
  const [quickLabel, setQuickLabel] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ClaimDocumentRequirement | null>(null)
  const [templateFile, setTemplateFile] = useState<File | null>(null)
  const [exampleFile, setExampleFile] = useState<File | null>(null)

  const form = useForm<RequirementValues>({
    resolver: zodResolver(requirementSchema),
    defaultValues: EMPTY_REQUIREMENT,
  })

  const refresh = () => {
    void requirementsQuery.refetch()
    onChanged()
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setEditing(null)
    setTemplateFile(null)
    setExampleFile(null)
    form.reset(EMPTY_REQUIREMENT)
  }

  const openCreate = () => {
    setEditing(null)
    setTemplateFile(null)
    setExampleFile(null)
    form.reset(EMPTY_REQUIREMENT)
    setDialogOpen(true)
  }

  const openEdit = (requirement: ClaimDocumentRequirement) => {
    setEditing(requirement)
    setTemplateFile(null)
    setExampleFile(null)
    form.reset({
      label: requirement.label,
      description: requirement.description,
      is_mandatory: requirement.mandatory,
      allows_multiple: requirement.allowsMultiple,
      applicable_claim_type_ids: requirement.claimTypeIds,
    })
    setDialogOpen(true)
  }

  const save = UseApiMutation<SubmitResponse, FormData>({
    // POST so PHP can read the files. _method=PATCH is added when editing.
    url: editing ? CLAIMS_API.requirement(editing.id) : CLAIMS_API.requirements,
    method: EMETHODS.POST,
    config: { headers: { 'Content-Type': 'multipart/form-data', ...(orgContextHeaders ?? {}) } },
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Requirement saved')
        closeDialog()
        refresh()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const quickAdd = UseApiMutation<SubmitResponse, Record<string, unknown>>({
    url: CLAIMS_API.requirements,
    method: EMETHODS.POST,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Requirement added')
        setQuickLabel('')
        refresh()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const toggleMandatory = UseApiMutation<SubmitResponse, { id: string; is_mandatory: boolean }>({
    url: (variables) => CLAIMS_API.requirement(variables.id),
    method: EMETHODS.PATCH,
    config: orgConfig,
    mutationOptions: {
      onSuccess: () => refresh(),
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  const remove = UseApiMutation<SubmitResponse, { id: string }>({
    url: (variables) => CLAIMS_API.requirement(variables.id),
    method: EMETHODS.DELETE,
    config: orgConfig,
    mutationOptions: {
      onSuccess: (response) => {
        ShowToast.success(response.message || 'Requirement removed')
        refresh()
      },
      onError: (error) => ShowToast.error(extractErrorMessage(error)),
    },
  })

  if (!insurer) {
    return (
      <ClaimSurface rounded="3xl" padding="lg">
        <p className="text-sm text-muted-foreground">Select an insurer to manage its document checklist.</p>
      </ClaimSurface>
    )
  }

  const visible = lossFilter === ALL_LOSSES
    ? requirements
    : requirements.filter((row) => row.claimTypeIds.length === 0 || row.claimTypeIds.includes(lossFilter))
  const requiredCount = visible.filter((row) => row.mandatory).length
  const scopeLabel = (row: ClaimDocumentRequirement) => row.claimTypeIds.length === 0
    ? 'All losses'
    : row.claimTypeIds.map((id) => typeNames.get(id) ?? `Type ${id}`).join(', ')

  const submitQuickAdd = () => {
    const label = quickLabel.trim()
    if (label.length < 2) {
      ShowToast.error('Enter a document name.')
      return
    }
    quickAdd.mutate({
      insurer_organization_id: Number(insurer.id),
      label,
      is_mandatory: true,
      allows_multiple: false,
      applicable_claim_type_ids: lossFilter === ALL_LOSSES ? [] : [Number(lossFilter)],
    })
  }

  return (
    <ClaimSurface rounded="3xl" padding="lg" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start gap-4">
        <InsurerAvatar name={insurer.name} dark size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-2xl font-bold tracking-tight">
            Document <span className="text-[#C20C0C]">requirements</span>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {insurer.name} · Checklist shown on every new motor claim.
          </p>
        </div>
        <Button type="button" className="rounded-full bg-[#C20C0C] hover:bg-[#C20C0C]/90" onClick={openCreate}>
          <Plus className="size-4" />
          Add requirement
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Label htmlFor="loss-type-filter" className="shrink-0 text-sm font-semibold text-muted-foreground">
            Show for
          </Label>
          <Select value={lossFilter} onValueChange={setLossFilter}>
            <SelectTrigger
              id="loss-type-filter"
              aria-label="Filter document requirements by loss type"
              className="h-11 w-full min-w-[14rem] max-w-sm rounded-full border-border/70 bg-background px-4 text-sm font-semibold shadow-none sm:w-72"
            >
              <SelectValue placeholder="All losses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_LOSSES}>All losses</SelectItem>
              {types.map((type) => (
                <SelectItem key={type.id} value={type.id}>
                  {type.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{requiredCount}</span> required
          <span className="ml-4 font-semibold text-foreground">{visible.length - requiredCount}</span> optional
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {requirementsQuery.isLoading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-muted/50" />
          ))
        ) : visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
            No document requirements{lossFilter === ALL_LOSSES ? ' for this insurer yet' : ' for this loss type'}.
          </p>
        ) : (
          visible.map((requirement, index) => (
            <div
              key={requirement.id}
              className="flex items-center gap-3 overflow-x-auto rounded-2xl border border-border/60 bg-card px-4 py-4 md:gap-4"
            >
              <GripVertical className="size-4 shrink-0 text-muted-foreground/50" aria-hidden />
              <span className="w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-xl',
                  requirement.mandatory ? 'bg-[#0d1220] text-white' : 'border border-border/60 bg-muted/50',
                )}
              >
                <FileText className="size-5" />
              </span>
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate font-semibold">
                  {requirement.label}
                  {requirement.insurerOrganizationId === null ? (
                    <span className="ml-2 align-middle text-xs font-medium text-muted-foreground">Default</span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {[
                    requirement.description,
                    requirement.allowsMultiple ? 'Multiple files' : null,
                  ].filter(Boolean).join(' · ') || '—'}
                  {requirement.templateUrl ? (
                    <>
                      {' · '}
                      <DocumentPopupLink className="text-[#C20C0C] hover:underline" href={requirement.templateUrl}>
                        Template
                      </DocumentPopupLink>
                    </>
                  ) : null}
                  {requirement.exampleUrl ? (
                    <>
                      {' · '}
                      <DocumentPopupLink className="text-[#C20C0C] hover:underline" href={requirement.exampleUrl}>
                        Sample
                      </DocumentPopupLink>
                    </>
                  ) : null}
                </p>
              </div>
              <span className="max-w-40 shrink-0 truncate rounded-full border border-border/70 px-3 py-1 text-xs font-semibold">
                {scopeLabel(requirement)}
              </span>
              <label className="flex shrink-0 items-center gap-3 text-sm font-semibold">
                <span className={cn('w-16 text-right', !requirement.mandatory && 'text-muted-foreground')}>
                  {requirement.mandatory ? 'Required' : 'Optional'}
                </span>
                <Switch
                  checked={requirement.mandatory}
                  disabled={toggleMandatory.isPending}
                  onCheckedChange={(checked) => toggleMandatory.mutate({ id: requirement.id, is_mandatory: checked })}
                  aria-label={`${requirement.label} required`}
                />
              </label>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  aria-label={`Edit ${requirement.label}`}
                  onClick={() => openEdit(requirement)}
                  className="flex size-9 items-center justify-center rounded-full border border-border/70 hover:bg-muted"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${requirement.label}`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Remove "${requirement.label}" from the checklist?`)) {
                      remove.mutate({ id: requirement.id })
                    }
                  }}
                  className="flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground hover:bg-red-50 hover:text-[#C20C0C]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))
        )}

        <form
          className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-border/70 p-4"
          onSubmit={(event) => {
            event.preventDefault()
            submitQuickAdd()
          }}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/70 text-[#C20C0C]">
            <Plus className="size-4" />
          </span>
          <input
            value={quickLabel}
            onChange={(event) => setQuickLabel(event.target.value)}
            placeholder="e.g. Police abstract, Photos of damage..."
            className="h-11 min-w-0 flex-1 rounded-xl border border-border/70 bg-background px-4 text-sm outline-none focus:border-[#C20C0C]/60 focus:ring-2 focus:ring-[#C20C0C]/15"
          />
          <Button type="submit" className="rounded-full bg-[#0d1220] px-6 hover:bg-[#0d1220]/90" disabled={quickAdd.isPending}>
            {quickAdd.isPending ? 'Adding…' : 'Add'}
          </Button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
        <Button type="button" variant="outline" className="rounded-full" disabled title="Coming soon">
          <Copy className="size-4" />
          Copy from another insurer
        </Button>
        <p className="text-sm text-muted-foreground">Changes save as you make them.</p>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => (open ? setDialogOpen(true) : closeDialog())}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit requirement' : 'Add requirement'}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3 py-2"
            onSubmit={form.handleSubmit((values) => {
              const formData = new FormData()
              // A shared default row keeps its scope; only new rows are tied to this insurer.
              if (!editing) formData.append('insurer_organization_id', insurer.id)
              formData.append('label', values.label.trim())
              formData.append('description', values.description ?? '')
              formData.append('is_mandatory', values.is_mandatory ? '1' : '0')
              formData.append('allows_multiple', values.allows_multiple ? '1' : '0')
              if (editing) formData.append('_method', 'PATCH')
              values.applicable_claim_type_ids.forEach((id) => formData.append('applicable_claim_type_ids[]', id))
              if (templateFile) formData.append('template', templateFile)
              if (exampleFile) formData.append('example', exampleFile)
              save.mutate(formData)
            })}
          >
            <ReuseableInput control={form.control} name="label" label="Label" className={claimFieldClass} required />
            <ReuseableInput control={form.control} name="description" label="Description" className={claimFieldClass} />
            <Controller
              control={form.control}
              name="is_mandatory"
              render={({ field }) => (
                <Label className="flex items-center gap-2 font-normal">
                  <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(Boolean(checked))} />
                  Required
                </Label>
              )}
            />
            <Controller
              control={form.control}
              name="allows_multiple"
              render={({ field }) => (
                <Label className="flex items-center gap-2 font-normal">
                  <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(Boolean(checked))} />
                  Allow more than one file
                </Label>
              )}
            />
            <div className="grid gap-2">
              <p className="text-sm font-medium">Loss types</p>
              <p className="text-xs text-muted-foreground">Leave all unticked to apply this document to every loss type.</p>
              {types.map((type) => (
                <Controller
                  key={type.id}
                  control={form.control}
                  name="applicable_claim_type_ids"
                  render={({ field }) => (
                    <Label className="flex items-center gap-2 font-normal">
                      <Checkbox
                        checked={field.value.includes(type.id)}
                        onCheckedChange={(checked) => {
                          field.onChange(checked ? [...field.value, type.id] : field.value.filter((id) => id !== type.id))
                        }}
                      />
                      {type.name}
                    </Label>
                  )}
                />
              ))}
            </div>
            <Label className="grid gap-1 text-sm font-medium">
              Template file
              {editing?.templateUrl && (
                <DocumentPopupLink className="text-sm font-normal text-primary underline" href={editing.templateUrl}>
                  Download current template
                </DocumentPopupLink>
              )}
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(event) => setTemplateFile(event.target.files?.[0] ?? null)} />
            </Label>
            <Label className="grid gap-1 text-sm font-medium">
              Example / sample file
              {editing?.exampleUrl && (
                <DocumentPopupLink className="text-sm font-normal text-primary underline" href={editing.exampleUrl}>
                  Download current sample
                </DocumentPopupLink>
              )}
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(event) => setExampleFile(event.target.files?.[0] ?? null)} />
            </Label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : 'Save requirement'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </ClaimSurface>
  )
}
