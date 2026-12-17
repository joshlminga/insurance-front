/* eslint-disable @typescript-eslint/no-explicit-any */
import { CardFooter } from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { 
    Button,
    ConfirmationDialog, 
    CustomDialogComponent, 
    ReusableDropdown, 
    ReuseableInput, 
    ReuseableRadioChoiceGroup, 
    SendInvoiceViaEmail 
} from '@/dev/core'
import { UseApiMutation, UseApiQuery } from '@/hooks/hooks'
import type { MpesaPayload, SubmitResponse } from '@/types/types'
import {
    EMETHODS,
    INSTALLMENT_FIELDS_VISIBLE,
    INVOICE_SESSION_STORAGE_KEY,
    PAYMENTPLANS,
    PURCHASE_SESSION_STORAGE_KEY,
    WHATSAPP_SHARE_ENABLED,
} from '@/utils/constatnts'
import { EPAYMENTTABS } from '@/utils/steps-config'
import { ShowToast } from '@/utils/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftCircle, ArrowRightCircle, Eye, Mail, Share2 } from 'lucide-react'
import React from 'react'
import { Controller, FormProvider, useForm, type Resolver } from 'react-hook-form'
import { PaymentDetailsSchema } from '@/types/form-schema'
import type { PaymentFormInput } from '@/types/schema'
import { extractErrorMessage } from '@/utils/helpers'
import { cn } from '@/lib/utils'
import { useCustomDialogContextFactory } from '@/hooks'
import { useActionWaitHold } from '@/hooks/use-action-wait-hold'
import { usePesapalPaymentFlow } from '@/hooks/use-pesapal-payment-flow'
import { usePaystackPaymentFlow } from '@/hooks/use-paystack-payment-flow'
import { getPaymentActionWaitDetail } from '@/lib/action-wait'
import { submitMotorCreditPayment } from '@/app/admin/credit/credit-payment'
import { resolveCreditCheckoutGate, type CreditPayerSnapshot } from '@/app/admin/credit/credit-payer'
import { CreditPayerHandoffDialog } from '@/app/admin/credit/components/CreditPayerHandoffDialog'
import { submitMotorCashPayment } from '@/app/payment/cash-payment'
import { CreditPendingBanner } from '@/app/admin/credit/components/CreditPendingBanner'
import { UseAuth } from '@/stores/auth-store'
import { getPaymentStatusPath, storePaymentStatusSession } from '@/app/payment/payment-session'
import type { AdminMotorStepProps } from '../admin-step-props'
import {
    readAdminMotorCustomerContact,
    readAdminMotorTargetInvoiceAmount,
    readAdminMotorTargetInvoiceId,
    isAdminMotorIssueCoverFlow,
} from '../admin-motor-session'
import { useNavigate } from 'react-router-dom'
import {
    motorInvoiceSummaryKey,
    motorPurchaseSummaryQueryOptions,
    MOTOR_PURCHASE_URLS,
    motorPurchaseSummaryKey,
    resolveTargetInvoiceBreakdownItem,
    shouldLockMotorPaymentPlan,
    formatMotorInstallmentLabel,
    resolveMotorStoredPaymentPlan,
    type MotorPurchaseSummaryData,
} from '@/app/customer/motor/motor-purchase-query'
import { PolicyDetailsConfirmDialog } from '@/app/customer/motor/steppers/policy-details-confirm-dialog'
import {
    fetchMotorPolicyDetails,
    type MotorPolicyDetails,
} from '@/utils/motor-policy-details'

type BoxHeaderProps = {
    title: string
    description?: string
}

const BoxHeader = ({ title, description }: BoxHeaderProps) => (
    <div className="flex flex-col gap-0.5 pb-2">
        <h2 className="text-sm font-semibold sm:text-lg">{title}</h2>
        {description ? (
            <p className="text-xs text-muted-foreground sm:text-sm">
                {description}
            </p>
        ) : null}
    </div>
)

const compactFieldClass =
    'w-full h-9.5 rounded-[4px] border border-[#BF162E] bg-white text-sm text-black'

const breakdownInputClass =
    'w-full h-9.5 rounded-[4px] border border-[#ADABAB] bg-neutral-50 text-sm text-black shadow-none disabled:opacity-100 disabled:cursor-default disabled:bg-neutral-50'

export const AdminMotorPaymentOptions: React.FC<AdminMotorStepProps> = ({
    goToNextStep,
    goToPrevStep,
    goToKyc,
    defaultCustomerContact,
}) => {
    const customerEmail = defaultCustomerContact?.email ?? readAdminMotorCustomerContact().email
    const navigate = useNavigate()
    const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState<string>('mpesa');
    const [purchaseId, setPurchaseId] = React.useState<string | null>(null);
    const [isPlanConfirmOpen, setIsPlanConfirmOpen] = React.useState(false);
    const [isPolicyConfirmOpen, setIsPolicyConfirmOpen] = React.useState(false)
    const [policyDetails, setPolicyDetails] = React.useState<MotorPolicyDetails | null>(null)
    const [isPolicyDetailsLoading, setIsPolicyDetailsLoading] = React.useState(false)
    const pendingPaymentDataRef = React.useRef<PaymentFormInput | null>(null)
    const lastAppliedPlanRef = React.useRef<string>('');
    const pendingPlanRef = React.useRef<string | null>(null);
    const isConfirmingPlanRef = React.useRef(false);
    const [targetInvoiceId] = React.useState<string | null>(() => readAdminMotorTargetInvoiceId());
    const [isIssueCoverFlow] = React.useState(() => isAdminMotorIssueCoverFlow());
    const [fallbackInvoiceAmount] = React.useState<string | null>(() => readAdminMotorTargetInvoiceAmount());
    // Only honor a target invoice when this session is Issue-cover; otherwise a
    // stale session key filters summary to another purchase's invoice (empty breakdown).
    const effectiveTargetInvoiceId = isIssueCoverFlow ? targetInvoiceId : null
    const [creditPending, setCreditPending] = React.useState<{
        message: string
        creditTransactionId?: number
        invoiceId?: string
    } | null>(null)
    const [isCreditSubmitting, setIsCreditSubmitting] = React.useState(false)
    const { user } = UseAuth()
    const currentUserId =
        user?.id != null && Number(user.id) > 0 ? Number(user.id) : null
    const [creditHandoff, setCreditHandoff] = React.useState<{
        invoiceId: string
        acknowledged: boolean
        snapshot: CreditPayerSnapshot
    } | null>(null)
    const [isCashSubmitting, setIsCashSubmitting] = React.useState(false)
    const [isPlanBreakdownUpdating, setIsPlanBreakdownUpdating] = React.useState(false)

    const {
        pollMode,
        isPolling: isGatewayPolling,
        stopPolling: stopGatewayPolling,
        startMpesaPolling,
        submitPesapal,
        usesPesapal,
        isPesapalSubmitting,
    } = usePesapalPaymentFlow({ flow: 'admin', goToNextStep })

    const {
        isPolling: isPaystackPolling,
        stopPolling: stopPaystackPolling,
        submitPaystack,
        usesPaystack,
        isPaystackSubmitting,
    } = usePaystackPaymentFlow({ flow: 'admin' })

    const isPolling = isGatewayPolling || isPaystackPolling
    const stopPolling = isPaystackPolling ? stopPaystackPolling : stopGatewayPolling

    useActionWaitHold('admin-motor-payment-poll', isPolling, {
        detail: getPaymentActionWaitDetail({
            isPaystack: isPaystackPolling,
            pollMode,
        }),
        onCancel: stopPolling,
    })

    React.useEffect(() => {
        const storedPurchaseKey =
            sessionStorage.getItem(PURCHASE_SESSION_STORAGE_KEY)
            ?? sessionStorage.getItem(INVOICE_SESSION_STORAGE_KEY)

        if (storedPurchaseKey) {
            setPurchaseId(storedPurchaseKey)
        } else {
            setPurchaseId(null)
        }
    }, [])

    const useInvoiceSummary = isIssueCoverFlow && Boolean(effectiveTargetInvoiceId)

    const { data: SummaryData, refetch: refetchSummary } = UseApiQuery<SubmitResponse>({
        url: useInvoiceSummary
            ? MOTOR_PURCHASE_URLS.invoiceSummary(effectiveTargetInvoiceId!)
            : purchaseId
                ? MOTOR_PURCHASE_URLS.summary(purchaseId)
                : '',
        queryKey: useInvoiceSummary
            ? motorInvoiceSummaryKey(effectiveTargetInvoiceId!)
            : motorPurchaseSummaryKey(purchaseId ?? '', effectiveTargetInvoiceId),
        params: useInvoiceSummary
            ? undefined
            : effectiveTargetInvoiceId
                ? { target_invoice_id: effectiveTargetInvoiceId }
                : undefined,
        queryOptions: {
            enabled: useInvoiceSummary ? Boolean(effectiveTargetInvoiceId) : Boolean(purchaseId),
            retry: 1,
            ...motorPurchaseSummaryQueryOptions,
        },
    })

    const form = useForm<PaymentFormInput>({
        resolver: zodResolver(PaymentDetailsSchema) as Resolver<PaymentFormInput>,
        defaultValues: {
            payment_method: 'mpesa',
            amount: 1.00,
            phone_number: '',
            invoice_id: '',
            payment_plans: '',
            first_installment: '',
            second_installment: '',
            third_installment: '',
            card_provider: 'paystack',
            paypal_email: '',
            pesapal_email: customerEmail ?? '',
            paystack_email: customerEmail ?? '',
            available_credit: '',
            unsettled_credit: '',
            unsettled_credit_limit: '',
            credit_acknowledged: false,
            mpesa_transaction_code: '',
            payment_proof_receipt: undefined,
        },
    })

    const summaryData = SummaryData?.data as MotorPurchaseSummaryData | undefined

    const payableItem = React.useMemo(() => {
        if (!summaryData) {
            return null
        }

        return resolveTargetInvoiceBreakdownItem(
            summaryData.invoice_breakdown?.items,
            effectiveTargetInvoiceId,
        )
    }, [summaryData, effectiveTargetInvoiceId])

    React.useEffect(() => {
        if (!summaryData) return

        if (payableItem?.installment_amount) {
            form.setValue('amount', Number(payableItem.installment_amount))
        } else if (fallbackInvoiceAmount) {
            form.setValue('amount', Number(fallbackInvoiceAmount))
        }

        if (payableItem?.id) {
            form.setValue('invoice_id', String(payableItem.id))
        }
    }, [summaryData, payableItem, form, fallbackInvoiceAmount])

    const paymentPlansLocked = React.useMemo(
        () => shouldLockMotorPaymentPlan(summaryData, payableItem),
        [summaryData, payableItem],
    )

    const lockedPaymentPlan = React.useMemo(
        () => resolveMotorStoredPaymentPlan(summaryData),
        [summaryData],
    )

    const lockedPaymentPlanLabel = React.useMemo(() => {
        if (!lockedPaymentPlan) {
            return null
        }

        return PAYMENTPLANS.find((plan) => plan.value === lockedPaymentPlan)?.label ?? lockedPaymentPlan
    }, [lockedPaymentPlan])

    const installmentLabel = React.useMemo(
        () => formatMotorInstallmentLabel(
            payableItem?.installment_number,
            payableItem?.total_installments,
        ),
        [payableItem],
    )

    const paymentPlansSubtitle = React.useMemo(() => {
        if (!paymentPlansLocked) {
            return 'Choose a payment plan and select how the customer will pay for this motor cover.'
        }

        if (installmentLabel) {
            return `Pay the ${installmentLabel.toLowerCase()} for this cover.`
        }

        return 'Complete payment for the outstanding invoice installment.'
    }, [paymentPlansLocked, installmentLabel])

    React.useEffect(() => {
        if (!paymentPlansLocked || !lockedPaymentPlan) return
        form.setValue('payment_plans', lockedPaymentPlan)
        lastAppliedPlanRef.current = lockedPaymentPlan
    }, [paymentPlansLocked, lockedPaymentPlan, form])

    const paymentPlanMutation = UseApiMutation<SubmitResponse, { payment_plan: string }>({
        url: `purchase/motor/${purchaseId}/payment-plan`,
        method: EMETHODS.POST,
        mutationOptions: {
            onSuccess: (data, variables) => {
                lastAppliedPlanRef.current = variables.payment_plan
                const schedule = data?.data?.payment_breakdown?.schedule
                form.setValue('first_installment', schedule?.[0]?.amount?.toString() ?? '')
                form.setValue('second_installment', schedule?.[1]?.amount?.toString() ?? '')
                form.setValue('third_installment', schedule?.[2]?.amount?.toString() ?? '')
                if (schedule?.[0]?.amount) {
                    form.setValue('amount', Number(schedule[0].amount))
                }
                refetchSummary()
            },
            onError: (error: any) => {
                const message = extractErrorMessage(error);
                ShowToast.error(message || "Failed to update payment plan!")
            },
        },
    })

    useActionWaitHold(
        'admin-motor-plan-update',
        isPlanBreakdownUpdating || paymentPlanMutation.isPending,
        {
            detail: 'Please wait while we recalculate the installment breakdown.',
        },
    )

    const isInteractionBlocked =
        isPlanBreakdownUpdating
        || paymentPlanMutation.isPending
        || isPolling
        || isPesapalSubmitting
        || isPaystackSubmitting
        || isCreditSubmitting
        || isCashSubmitting

    const selectedPaymentPlan = form.watch('payment_plans')

    const visibleInstallmentCount = selectedPaymentPlan
        ? INSTALLMENT_FIELDS_VISIBLE[selectedPaymentPlan] ?? 0
        : 0

    React.useEffect(() => {
        if (!selectedPaymentPlan) return
        if (selectedPaymentPlan === 'Full') {
            form.setValue('second_installment', '')
            form.setValue('third_installment', '')
        } else if (selectedPaymentPlan === 'Two_Installment') {
            form.setValue('third_installment', '')
        }
    }, [selectedPaymentPlan, form])

    const cancelPlanChange = React.useCallback(() => {
        pendingPlanRef.current = null
        setIsPlanConfirmOpen(false)
    }, [])

    const confirmPlanChange = React.useCallback(async () => {
        isConfirmingPlanRef.current = true
        setIsPlanBreakdownUpdating(true)
        try {
            const nextPlan = pendingPlanRef.current
            if (!nextPlan || !purchaseId) return
            form.setValue('payment_plans', nextPlan)
            form.setValue('first_installment', '')
            form.setValue('second_installment', '')
            form.setValue('third_installment', '')
            try {
                await paymentPlanMutation.mutateAsync({ payment_plan: nextPlan })
                await refetchSummary()
            } catch {
                form.setValue('payment_plans', lastAppliedPlanRef.current)
            }
        } finally {
            isConfirmingPlanRef.current = false
            pendingPlanRef.current = null
            setIsPlanConfirmOpen(false)
            setIsPlanBreakdownUpdating(false)
        }
    }, [form, paymentPlanMutation, purchaseId, refetchSummary])

    const handlePaymentMethodChange = (value: string) => {
        setSelectedPaymentMethod(value)
        form.setValue('payment_method', value as 'mpesa' | 'card' | 'pesapal' | 'paypal' | 'credit' | 'cash')
        form.clearErrors()
    }

    const submitMutation = UseApiMutation<SubmitResponse, MpesaPayload>({
        url: 'mpesa/stk-push',
        method: EMETHODS.POST,
        mutationOptions: {
            onSuccess: (data) => {
                const checkoutId = data.CheckoutRequestID || data.data?.CheckoutRequestID || data.data?.checkout_request_id
                if (!checkoutId) {
                    ShowToast.error(data.message || 'Failed to initiate payment.')
                    return
                }
                ShowToast.success('Check your phone and enter your M-Pesa PIN.')
                startMpesaPolling(String(checkoutId))
            },
            onError: (error: any) => {
                const message = extractErrorMessage(error);
                ShowToast.error(message || "Submission failed!")
            },
        },
    })

    const payCreditInvoice = async (invoiceId: string, acknowledged: boolean) => {
        const result = await submitMotorCreditPayment(invoiceId, {
            credit_acknowledged: acknowledged,
        })
        if (result.kind === 'pending_approval') {
            const pendingInvoiceId = String(result.invoiceId ?? invoiceId)
            setCreditPending({
                message: result.message,
                creditTransactionId: result.creditTransactionId,
                invoiceId: pendingInvoiceId,
            })
            ShowToast.success(result.message)
            navigate(`${getPaymentStatusPath('credit', 'pending')}?invoice_id=${encodeURIComponent(pendingInvoiceId)}`)
            return
        }
        if (result.kind === 'validation_error') {
            ShowToast.error(result.message)
            return
        }
        ShowToast.success(result.message || 'Credit payment submitted successfully')
        navigate(getPaymentStatusPath('credit', 'success'))
    }

    // Actual payment after user confirms policy details in the dialog.
    const onSubmit = async (data: PaymentFormInput) => {
        if (usesPesapal(data)) {
            submitPesapal(data)
            return
        }

        if (data.payment_method === 'credit') {
            if (!data.invoice_id) {
                ShowToast.error('Invoice is missing. Please refresh and try again.')
                return
            }
            setCreditPending(null)
            setIsCreditSubmitting(true)
            storePaymentStatusSession({ flow: 'admin', invoiceId: data.invoice_id })
            try {
                const gate = await resolveCreditCheckoutGate(data.invoice_id)
                if (gate.kind === 'handoff') {
                    setCreditHandoff({
                        invoiceId: data.invoice_id,
                        acknowledged: Boolean(data.credit_acknowledged),
                        snapshot: gate.snapshot,
                    })
                    return
                }
                if (gate.kind === 'blocked') {
                    ShowToast.error(gate.message)
                    return
                }
                await payCreditInvoice(data.invoice_id, Boolean(data.credit_acknowledged))
            } catch (error) {
                ShowToast.error(extractErrorMessage(error))
                navigate(getPaymentStatusPath('credit', 'failed'))
            } finally {
                setIsCreditSubmitting(false)
            }
            return
        }

        if (usesPaystack(data)) {
            storePaymentStatusSession({ flow: 'admin', invoiceId: data.invoice_id })
            submitPaystack(data)
            return
        }

        // Cash stays pending until Finance confirms. Do not jump to the receipt step.
        if (data.payment_method === 'cash') {
            if (!data.invoice_id) {
                ShowToast.error('Invoice is missing. Please refresh and try again.')
                return
            }
            if (!(data.payment_proof_receipt instanceof File)) {
                ShowToast.error('Upload a receipt or proof of payment.')
                return
            }
            setIsCashSubmitting(true)
            storePaymentStatusSession({ flow: 'admin', invoiceId: data.invoice_id })
            try {
                await submitMotorCashPayment({
                    invoiceId: data.invoice_id,
                    proof: data.payment_proof_receipt,
                })
                ShowToast.success('Cash proof submitted. Waiting for Finance confirmation.')
                navigate(`${getPaymentStatusPath('cash', 'pending')}?invoice_id=${encodeURIComponent(data.invoice_id)}`)
            } catch (error) {
                ShowToast.error(extractErrorMessage(error))
            } finally {
                setIsCashSubmitting(false)
            }
            return
        }

        if (data.payment_method !== 'mpesa') {
            goToNextStep?.()
            return
        }
        storePaymentStatusSession({ flow: 'admin', invoiceId: data.invoice_id })
        const payload: MpesaPayload = {
            phone: data.phone_number ?? '',
            amount: data.amount ?? 0,
            invoice_id: data.invoice_id ?? '',
        }
        submitMutation.mutate(payload)
    }

    // Proceed To Payment → fetch policy preview → confirm dialog (do not pay yet).
    const handleProceedToPayment = async (data: PaymentFormInput) => {
        if (!purchaseId) {
            ShowToast.error('Purchase session is missing. Please refresh and try again.')
            return
        }

        setIsPolicyDetailsLoading(true)
        try {
            const details = await fetchMotorPolicyDetails(purchaseId)
            pendingPaymentDataRef.current = data
            setPolicyDetails(details)
            setIsPolicyConfirmOpen(true)
        } catch (error) {
            ShowToast.error(
                extractErrorMessage(error) || 'Failed to load policy details. Please try again.',
            )
        } finally {
            setIsPolicyDetailsLoading(false)
        }
    }

    const confirmPolicyDetails = () => {
        const data = pendingPaymentDataRef.current
        setIsPolicyConfirmOpen(false)
        pendingPaymentDataRef.current = null
        if (data) {
            void onSubmit(data)
        }
    }

    const changePolicyDetails = () => {
        setIsPolicyConfirmOpen(false)
        pendingPaymentDataRef.current = null
        setPolicyDetails(null)
        goToKyc?.()
    }

    const createDownloadMutation = (purchaseId: string) =>
        UseApiMutation<Blob, string>({
            url: `document/motor/invoice-all/${purchaseId}`,
            method: EMETHODS.GET,
            config: {
                responseType: 'blob',
            },
            mutationOptions: {
                onSuccess: (data) => {
                    const blob = new Blob([data], { type: 'application/pdf' })
                    const url = window.URL.createObjectURL(blob)
                    const width = 1000;
                    const height = 900;
                    const left = (window.screen.width / 2) - (width / 2);
                    const top = (window.screen.height / 2) - (height / 2);

                    const previewWindow = window.open(url, 'DocumentPreview', `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes`);
                    if (previewWindow) {
                        previewWindow.focus();
                    } else {
                        ShowToast.error("Pop-up blocked! Please allow pop-ups to preview the document.");
                    }
                    ShowToast.success(`Invoice preview opened`);
                },
                onError: (error: unknown) => {
                    const message = extractErrorMessage(error)
                    ShowToast.error(message || "Download failed!")
                },
            },
        })
    const InvoiceViewMutation = createDownloadMutation(String(purchaseId))

    const { handleDialogContextSwitch, dialogContent, dialogOpen } =
        useCustomDialogContextFactory<{
            refetch?: () => Promise<any>
            data?: any
            requireRecipientEmail?: boolean
            defaultEmail?: string
        }>()

    return (
        <>
            <FormProvider {...form}>
                <form
                    onSubmit={form.handleSubmit(handleProceedToPayment, (errors) => {
                        // invoice_id is hidden — surface it so Proceed does not look "dead"
                        if (errors.invoice_id?.message) {
                            ShowToast.error(String(errors.invoice_id.message))
                            return
                        }
                        const first = Object.values(errors)[0] as { message?: string } | undefined
                        if (first?.message) {
                            ShowToast.error(String(first.message))
                        }
                    })}
                    className="w-full mx-auto bg-transparent">
                    <div className="rounded-2xl border border-[#ADABAB]/50 bg-linear-to-b from-white to-neutral-50/90 p-4 shadow-sm sm:p-6">
                        <div className="w-full pb-2">
                            <h1 className="text-xl font-bold leading-tight tracking-tight sm:text-2xl">
                                Payment <span className="text-[#BF162E]">Options</span>
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm text-black/70 sm:text-base">
                                {paymentPlansSubtitle}
                            </p>
                        </div>

                        <div className="mt-4 space-y-4">
                            {!paymentPlansLocked ? (
                            <div className="rounded-xl border border-black/20 bg-white p-2.5 sm:p-4">
                                <BoxHeader
                                    title="Payment Plans"
                                    description="Review the amounts due for each installment."
                                />
                                <div className="mt-2.5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end **:data-[slot=field-label]:text-sm **:data-[slot=field-label]:mb-1">
                                    <div className="w-full lg:col-span-4">
                                    <Controller
                                        name="payment_plans"
                                        control={form.control}
                                        render={({ field, fieldState }) => (
                                            <Field
                                                data-invalid={fieldState.invalid}
                                                className="w-full flex-col gap-0">
                                                <FieldLabel>Select an installment schedule.</FieldLabel>
                                                <Select
                                                    value={field.value || undefined}
                                                    disabled={paymentPlansLocked || isInteractionBlocked}
                                                    onValueChange={(value) => {
                                                        const previous = field.value ?? ''
                                                        if (value === previous) return
                                                        if (!purchaseId) {
                                                            field.onChange(value)
                                                            return
                                                        }
                                                        pendingPlanRef.current = value
                                                        setIsPlanConfirmOpen(true)
                                                    }}>
                                                    <SelectTrigger
                                                        aria-invalid={fieldState.invalid}
                                                        className={cn(
                                                            compactFieldClass,
                                                            fieldState.invalid &&
                                                            'border-[#BF162E] focus:ring-[#BF162E]'
                                                        )}>
                                                        <SelectValue placeholder="Select an option" />
                                                    </SelectTrigger>
                                                    <SelectContent className="">
                                                        {PAYMENTPLANS.map((option) => (
                                                            <SelectItem key={option.value} value={option.value}>
                                                                {option.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                {fieldState.error && (
                                                    <FieldError className="mt-1 text-sm text-[#BF162E]">
                                                        {fieldState.error.message}
                                                    </FieldError>
                                                )}
                                            </Field>
                                        )}
                                    />
                                    </div>
                                    <div className="w-full lg:col-span-8">
                                {visibleInstallmentCount > 0 ? (
                                    <div
                                        className={cn(
                                            'grid gap-2.5 sm:gap-4',
                                            visibleInstallmentCount === 1 && 'grid-cols-1',
                                            visibleInstallmentCount === 2 && 'grid-cols-1 sm:grid-cols-2',
                                            visibleInstallmentCount >= 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                        )}>
                                        {visibleInstallmentCount >= 1 && (
                                            <ReuseableInput
                                                className={breakdownInputClass}
                                                control={form.control}
                                                name="first_installment"
                                                label={
                                                    selectedPaymentPlan === 'Full'
                                                        ? 'Full installment'
                                                        : '1st installment'
                                                }
                                                disabled
                                                thousandsSeparator
                                            />
                                        )}
                                        {visibleInstallmentCount >= 2 && (
                                            <ReuseableInput
                                                className={breakdownInputClass}
                                                control={form.control}
                                                name="second_installment"
                                                label="2nd installment"
                                                disabled
                                                thousandsSeparator
                                            />
                                        )}
                                        {visibleInstallmentCount >= 3 && (
                                            <ReuseableInput
                                                className={breakdownInputClass}
                                                control={form.control}
                                                name="third_installment"
                                                label="3rd installment"
                                                disabled
                                                thousandsSeparator
                                            />
                                        )}
                                    </div>
                                ) : (
                                    <Field className="w-full flex-col gap-0">
                                        <FieldLabel className="invisible" aria-hidden="true">
                                            Select an installment schedule.
                                        </FieldLabel>
                                        <p className="flex h-9.5 items-center text-sm text-black/70">
                                            Select a payment plan to see the installment breakdown.
                                        </p>
                                    </Field>
                                )}
                                    </div>
                                </div>
                            </div>
                            ) : (
                            <div className="rounded-xl border border-black/20 bg-white p-2.5 sm:p-4">
                                <BoxHeader
                                    title="Payment Plan"
                                    description="This installment is fixed because earlier payments have already been made."
                                />
                                <div className="mt-2.5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="rounded-[4px] border border-[#ADABAB] bg-neutral-50 px-3 py-2.5">
                                        <p className="text-xs text-black/60">Plan</p>
                                        <p className="text-sm font-medium text-black">
                                            {lockedPaymentPlanLabel ?? 'Installment plan'}
                                        </p>
                                    </div>
                                    {installmentLabel ? (
                                        <div className="rounded-[4px] border border-[#ADABAB] bg-neutral-50 px-3 py-2.5">
                                            <p className="text-xs text-black/60">Installment</p>
                                            <p className="text-sm font-medium text-black">{installmentLabel}</p>
                                        </div>
                                    ) : null}
                                    <div className="rounded-[4px] border border-[#ADABAB] bg-neutral-50 px-3 py-2.5">
                                        <p className="text-xs text-black/60">Amount due</p>
                                        <p className="text-sm font-medium text-black">
                                            {payableItem?.installment_amount
                                                ? Number(payableItem.installment_amount).toLocaleString()
                                                : '—'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            )}

                            <div className="rounded-xl border border-black/20 bg-white p-2.5 sm:p-4 [&_h2]:text-black [&_p]:text-black/70 [&_.mt-6]:mt-4.5">
                                <BoxHeader
                                    title="Preferred Payment Method"
                                    description="Choose how the customer will complete this payment."
                                />
                                <ReuseableRadioChoiceGroup
                                    variant="tabs"
                                    layout="horizontal"
                                    activeColor="#BF162E"
                                    selectorPosition="left"
                                    showSelector={true}
                                    imagePriority
                                    borderOnlyActive
                                    neutralSelector
                                    value={selectedPaymentMethod}
                                    onValueChange={handlePaymentMethodChange}
                                    items={EPAYMENTTABS}
                                />
                            </div>
                        </div>
                    </div>

                    <ConfirmationDialog
                        open={isPlanConfirmOpen}
                        onOpenChange={(open) => {
                            setIsPlanConfirmOpen(open)
                            if (!open && !isConfirmingPlanRef.current) {
                                pendingPlanRef.current = null
                            }
                        }}
                        title="Change payment plan?"
                        description="This will recalculate your installment schedule on the invoice."
                        confirmButtonText="Yes, change"
                        cancelButtonText="Cancel"
                        onConfirm={confirmPlanChange}
                        onCancel={cancelPlanChange}
                        isPending={paymentPlanMutation.isPending || isPlanBreakdownUpdating}
                    />

                    {creditPending ? (
                        <div className="mt-4 px-1">
                            <CreditPendingBanner
                                message={creditPending.message}
                                creditTransactionId={creditPending.creditTransactionId}
                                invoiceId={creditPending.invoiceId}
                            />
                        </div>
                    ) : null}

                    <CardFooter className="mt-4 w-full flex flex-col gap-3 px-0 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="button"
                            disabled={isInteractionBlocked}
                            className="w-full rounded-full border border-[#BF162E] bg-transparent text-[#BF162E] hover:bg-[#BF162E]/10 sm:w-auto disabled:opacity-50"
                            leftIcon={<ArrowLeftCircle />}
                            onClick={() => goToPrevStep?.()}>
                            Previous
                        </Button>

                        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                            <ReusableDropdown
                                trigger={
                                    <Button
                                        variant="outline"
                                        disabled={isInteractionBlocked}
                                        className="w-full border-[#BF162E] bg-transparent text-[#BF162E] hover:bg-[#BF162E] hover:text-white focus-visible:ring-[#BF162E]/30 disabled:opacity-50 lg:w-auto">
                                        Generate Invoice
                                    </Button>
                                }
                                items={[
                                    ...(WHATSAPP_SHARE_ENABLED
                                        ? [{
                                            label: "WhatsApp",
                                            icon: <Share2 className="w-4 h-4" />,
                                        }]
                                        : []),
                                    {
                                        label: "Email",
                                        icon: <Mail className="w-4 h-4" />,
                                        onClick: () => {
                                            handleDialogContextSwitch({
                                                componentProps: {
                                                    data: purchaseId,
                                                    requireRecipientEmail: true,
                                                    defaultEmail: customerEmail,
                                                    endpointUrl: 'document/motor/send-invoice-via-email',
                                                },
                                                Component: SendInvoiceViaEmail,
                                            })
                                        }
                                    },
                                    {
                                        label: "View Online",
                                        icon: <Eye className="w-4 h-4" />,
                                        onClick: () => {
                                            InvoiceViewMutation.mutate(String(purchaseId))
                                        },
                                    }
                                ]} />
                            <Button
                                type="submit"
                                disabled={isInteractionBlocked || isPolicyDetailsLoading}
                                className="w-full rounded-full bg-[#BF162E]/90 hover:bg-[#BF162E] sm:w-auto disabled:opacity-50"
                                rightIcon={<ArrowRightCircle />}>
                                {isPlanBreakdownUpdating || paymentPlanMutation.isPending
                                    ? 'Updating plan...'
                                    : isPolicyDetailsLoading
                                    ? 'Loading details...'
                                    : isPolling || isPesapalSubmitting || isPaystackSubmitting || isCreditSubmitting || isCashSubmitting
                                    ? 'Processing...'
                                    : 'Proceed To Payment'}
                            </Button>
                        </div>
                    </CardFooter>
                </form>
            </FormProvider>

            <PolicyDetailsConfirmDialog
                open={isPolicyConfirmOpen}
                onOpenChange={(open) => {
                    setIsPolicyConfirmOpen(open)
                    if (!open) {
                        pendingPaymentDataRef.current = null
                    }
                }}
                details={policyDetails}
                certificateEmail={summaryData?.invoice?.email}
                onConfirm={confirmPolicyDetails}
                onChangeDetails={changePolicyDetails}
            />

            <CustomDialogComponent
                {...{ handleDialogContextSwitch, dialogOpen }}
                className='sm:max-w-fit w-[95vw] sm:w-auto p-4 sm:p-6'>
                {dialogContent?.Component && (
                    <dialogContent.Component
                        {...{
                            componentProps: dialogContent.componentProps,
                            handleDialogContextSwitch,
                        }}
                    />
                )}
            </CustomDialogComponent>

            <CreditPayerHandoffDialog
                open={creditHandoff != null}
                invoiceId={creditHandoff?.invoiceId ?? ''}
                snapshot={creditHandoff?.snapshot ?? null}
                currentUserId={currentUserId}
                onOpenChange={(open) => {
                    if (!open) setCreditHandoff(null)
                }}
                onPaySelf={async () => {
                    if (!creditHandoff) return
                    setIsCreditSubmitting(true)
                    try {
                        await payCreditInvoice(
                            creditHandoff.invoiceId,
                            creditHandoff.acknowledged
                        )
                    } catch (error) {
                        ShowToast.error(extractErrorMessage(error))
                        navigate(getPaymentStatusPath('credit', 'failed'))
                    } finally {
                        setIsCreditSubmitting(false)
                    }
                }}
            />

        </>
    )
}
