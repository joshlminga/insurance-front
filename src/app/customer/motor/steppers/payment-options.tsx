/* eslint-disable @typescript-eslint/no-explicit-any */
import { CardFooter } from '@/components/ui/card'
import { Field, FieldError } from '@/components/ui/field'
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
import type { 
    CustomerVerificationDetailsProps, 
    MpesaPayload, 
    SubmitResponse 
} from '@/types/types'
import {
    EMETHODS,
    INSTALLMENT_FIELDS_VISIBLE,
    INVOICE_SESSION_STORAGE_KEY,
    PAYMENTPLANS,
    PURCHASE_SESSION_STORAGE_KEY,
    WHATSAPP_SHARE_ENABLED,
} from '@/utils/constatnts'
import { customerPaymentTabs } from '@/utils/steps-config'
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
import { submitMotorCashPayment } from '@/app/payment/cash-payment'
import { CreditPendingBanner } from '@/app/admin/credit/components/CreditPendingBanner'
import { CreditScheduleStatusPanel } from '@/app/admin/credit/components/CreditScheduleStatusPanel'
import { storePaymentStatusSession } from '@/app/payment/payment-session'
import { EROUTES } from '@/utils/enums'
import { useNavigate } from 'react-router-dom'
import {
    motorPurchaseSummaryQueryOptions,
    MOTOR_PURCHASE_URLS,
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


export const PaymentOptions: React.FC<CustomerVerificationDetailsProps> = ({
    goToNextStep,
    goToPrevStep,
    goToKyc,
}) => {
    const navigate = useNavigate()
    const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState<string>('mpesa');
    const [purchaseId, setPurchaseId] = React.useState<string | null>(null)
    const [isPlanConfirmOpen, setIsPlanConfirmOpen] = React.useState(false);
    const [isPolicyConfirmOpen, setIsPolicyConfirmOpen] = React.useState(false)
    const [policyDetails, setPolicyDetails] = React.useState<MotorPolicyDetails | null>(null)
    const [isPolicyDetailsLoading, setIsPolicyDetailsLoading] = React.useState(false)
    const pendingPaymentDataRef = React.useRef<PaymentFormInput | null>(null)
    const lastAppliedPlanRef = React.useRef<string>('');
    const pendingPlanRef = React.useRef<string | null>(null);
    const isConfirmingPlanRef = React.useRef(false);
    const [creditPending, setCreditPending] = React.useState<{
        message: string
        creditTransactionId?: number
        invoiceId?: string
    } | null>(null)
    const [isCreditSubmitting, setIsCreditSubmitting] = React.useState(false)
    const [isCashSubmitting, setIsCashSubmitting] = React.useState(false)

    const {
        pollMode,
        isPolling: isGatewayPolling,
        stopPolling: stopGatewayPolling,
        startMpesaPolling,
        submitPesapal,
        usesPesapal,
        isPesapalSubmitting,
    } = usePesapalPaymentFlow({ flow: 'motor', goToNextStep })

    const {
        isPolling: isPaystackPolling,
        stopPolling: stopPaystackPolling,
        submitPaystack,
        usesPaystack,
        isPaystackSubmitting,
    } = usePaystackPaymentFlow({ flow: 'motor' })

    const isPolling = isGatewayPolling || isPaystackPolling
    const stopPolling = isPaystackPolling ? stopPaystackPolling : stopGatewayPolling

    useActionWaitHold('customer-motor-payment-poll', isPolling, {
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

    const { data: SummaryData, refetch: refetchSummary } = UseApiQuery<SubmitResponse>({
        url: purchaseId ? MOTOR_PURCHASE_URLS.summary(purchaseId) : '',
        queryOptions: {
            enabled: !!purchaseId,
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
            pesapal_email: '',
            paystack_email: '',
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
            null,
        )
    }, [summaryData])

    React.useEffect(() => {
        if (!summaryData) return

        if (payableItem?.installment_amount) {
            form.setValue('amount', Number(payableItem.installment_amount))
        }

        if (payableItem?.id) {
            form.setValue('invoice_id', String(payableItem.id))
        }
    }, [summaryData, payableItem, form])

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
        try {
            const nextPlan = pendingPlanRef.current
            if (!nextPlan || !purchaseId) return
            form.setValue('payment_plans', nextPlan)
            try {
                await paymentPlanMutation.mutateAsync({ payment_plan: nextPlan })
            } catch {
                form.setValue('payment_plans', lastAppliedPlanRef.current)
            }
        } finally {
            isConfirmingPlanRef.current = false
            pendingPlanRef.current = null
            setIsPlanConfirmOpen(false)
        }
    }, [form, paymentPlanMutation, purchaseId])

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
            storePaymentStatusSession({ flow: 'motor', invoiceId: data.invoice_id })
            try {
                const result = await submitMotorCreditPayment(data.invoice_id, {
                    credit_acknowledged: data.credit_acknowledged,
                })
                if (result.kind === 'pending_approval') {
                    const invoiceId = String(result.invoiceId ?? data.invoice_id)
                    setCreditPending({
                        message: result.message,
                        creditTransactionId: result.creditTransactionId,
                        invoiceId,
                    })
                    ShowToast.success(result.message)
                    navigate(`${EROUTES.PAYMENT_CREDIT_PENDING}?invoice_id=${encodeURIComponent(invoiceId)}`)
                    return
                }
                if (result.kind === 'validation_error') {
                    ShowToast.error(result.message)
                    return
                }
                ShowToast.success(result.message || 'Credit payment submitted successfully')
                navigate(EROUTES.PAYMENT_CREDIT_SUCCESS)
            } catch (error) {
                ShowToast.error(extractErrorMessage(error))
                navigate(EROUTES.PAYMENT_CREDIT_FAILED)
            } finally {
                setIsCreditSubmitting(false)
            }
            return
        }

        if (usesPaystack(data)) {
            storePaymentStatusSession({ flow: 'motor', invoiceId: data.invoice_id })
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
            storePaymentStatusSession({ flow: 'motor', invoiceId: data.invoice_id })
            try {
                await submitMotorCashPayment({
                    invoiceId: data.invoice_id,
                    proof: data.payment_proof_receipt,
                })
                ShowToast.success('Cash proof submitted. Waiting for Finance confirmation.')
                navigate(`${EROUTES.PAYMENT_CASH_PENDING}?invoice_id=${encodeURIComponent(data.invoice_id)}`)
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
        storePaymentStatusSession({ flow: 'motor', invoiceId: data.invoice_id })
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
        }>()

    return (
        <>
            <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(handleProceedToPayment)} className="w-full mx-auto bg-transparent">
                    <div className='w-full items-center justify-center p-2 sm:p-4'>
                        <div className="w-full min-h-45.5 h-auto rounded-[3px] bg-[#D9D9D95E] shadow-[0px_4px_4px_0px_#00000040] p-4 sm:p-6 mb-4">
                            {!paymentPlansLocked ? (
                            <>
                            <div className="w-full sm:w-auto mb-4">
                                <label htmlFor="payment_plans" className="font-medium text-[15px] text-black block mb-2">
                                    Payment Plans:
                                </label>
                                <div className="w-full sm:w-fit sm:min-w-50 h-auto">
                                    <Controller
                                        name="payment_plans"
                                        control={form.control}
                                        render={({ field, fieldState }) => (
                                            <Field
                                                data-invalid={fieldState.invalid}
                                                className="w-full">
                                                <Select
                                                    value={field.value || undefined}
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
                                                            'w-full h-10 rounded-[3px] border border-[#ADABAB] bg-white text-sm',
                                                            fieldState.invalid &&
                                                            'border-red-500 focus:ring-red-500'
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
                                                    <FieldError className="mt-1 text-sm text-red-500">
                                                        {fieldState.error.message}
                                                    </FieldError>
                                                )}
                                            </Field>
                                        )}
                                    />
                                </div>
                            </div>
                            {visibleInstallmentCount > 0 ? (
                                <div
                                    className={cn(
                                        'grid gap-3 sm:gap-4',
                                        visibleInstallmentCount === 1 && 'grid-cols-1 sm:max-w-md',
                                        visibleInstallmentCount === 2 && 'grid-cols-1 sm:grid-cols-2',
                                        visibleInstallmentCount >= 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                    )}>
                                    {visibleInstallmentCount >= 1 && (
                                        <ReuseableInput
                                            className="w-full h-10 rounded-[5px] border border-[#ADABAB] bg-white text-black"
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
                                            className="w-full h-10 rounded-[5px] border border-[#ADABAB] bg-white text-black"
                                            control={form.control}
                                            name="second_installment"
                                            label="2nd installment"
                                            disabled
                                            thousandsSeparator
                                        />
                                    )}
                                    {visibleInstallmentCount >= 3 && (
                                        <ReuseableInput
                                            className="w-full h-10 rounded-[5px] border border-[#ADABAB] bg-white text-black"
                                            control={form.control}
                                            name="third_installment"
                                            label="3rd installment"
                                            disabled
                                            thousandsSeparator
                                        />
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Select a payment plan above to see the installment schedule.
                                </p>
                            )}
                            </>
                            ) : (
                            <div className="space-y-4">
                                <div>
                                    <p className="font-medium text-[15px] text-black">Payment Plan</p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {installmentLabel
                                            ? `Pay the ${installmentLabel.toLowerCase()} for this cover.`
                                            : 'Complete payment for the outstanding invoice installment.'}
                                    </p>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div className="rounded-[5px] border border-[#ADABAB] bg-white px-3 py-2.5">
                                        <p className="text-xs text-muted-foreground">Plan</p>
                                        <p className="text-sm font-medium text-black">
                                            {lockedPaymentPlanLabel ?? 'Installment plan'}
                                        </p>
                                    </div>
                                    {installmentLabel ? (
                                        <div className="rounded-[5px] border border-[#ADABAB] bg-white px-3 py-2.5">
                                            <p className="text-xs text-muted-foreground">Installment</p>
                                            <p className="text-sm font-medium text-black">{installmentLabel}</p>
                                        </div>
                                    ) : null}
                                    <div className="rounded-[5px] border border-[#ADABAB] bg-white px-3 py-2.5">
                                        <p className="text-xs text-muted-foreground">Amount due</p>
                                        <p className="text-sm font-medium text-black">
                                            {payableItem?.installment_amount
                                                ? Number(payableItem.installment_amount).toLocaleString()
                                                : '—'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            )}
                        </div>
                        <div className="w-full py-3">
                            <h6 className='text-base sm:text-lg font-bold'>Please Select Your Preferred Payment Option</h6>
                        </div>
                        <ReuseableRadioChoiceGroup
                            variant="tabs"
                            layout="horizontal"
                            activeColor="#D3EDFF"
                            selectorPosition="left"
                            showSelector={true}
                            value={selectedPaymentMethod}
                            onValueChange={handlePaymentMethodChange}
                            items={customerPaymentTabs()}
                        />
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
                        isPending={paymentPlanMutation.isPending}
                    />

                    {creditPending ? (
                        <div className="px-2 sm:px-4 space-y-4">
                            <CreditPendingBanner
                                message={creditPending.message}
                                creditTransactionId={creditPending.creditTransactionId}
                                invoiceId={creditPending.invoiceId}
                                showDashboardLink={false}
                            />
                            {creditPending.invoiceId ? (
                                <CreditScheduleStatusPanel
                                    invoiceId={creditPending.invoiceId}
                                    onProceeded={() => goToNextStep?.()}
                                    showReceiptButton={false}
                                />
                            ) : null}
                        </div>
                    ) : null}

                    <CardFooter className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-3 px-0">
                        <Button
                            type="button"
                            className="w-full sm:w-auto rounded-full border border-[#C20C0C] text-[#C20C0C] bg-transparent hover:bg-[#C20C0C]/10"
                            leftIcon={<ArrowLeftCircle />}
                            onClick={() => goToPrevStep?.()}>
                            Previous
                        </Button>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <ReusableDropdown
                                trigger={
                                    <Button
                                        variant="outline"
                                        className=" w-full lg:w-auto border-[#C20C0C] bg-[#FFF5F5] text-[#C20C0C] hover:bg-[#C20C0C] hover:text-white focus-visible:ring-[#C20C0C]/30">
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
                                disabled={isPolling || isPesapalSubmitting || isPaystackSubmitting || isCreditSubmitting || isCashSubmitting || isPolicyDetailsLoading}
                                className="w-full sm:w-auto bg-[#C20C0C]/80 rounded-full hover:bg-[#C20C0C]"
                                rightIcon={<ArrowRightCircle />}>
                                {isPolicyDetailsLoading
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
        </>
    )
}
