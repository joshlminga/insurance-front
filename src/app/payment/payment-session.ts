import { EPREFIX, EROUTES } from '@/utils/enums'
import { ADMIN_ACTIVE_QUOTATION_PRODUCT_KEY } from '@/utils/constatnts'
import { useStepperStore } from '@/stores/stepper-store'
import type { NavigateFunction } from 'react-router-dom'

/**
 * Which purchase flow started this payment.
 * Like a PHP session flag: we need it later to send the user back to the right receipt.
 */
export type PaymentStatusFlow = 'motor' | 'marine' | 'travel' | 'admin'

function isAdminTravelPaymentActive(): boolean {
    if (typeof window === 'undefined') return false
    return sessionStorage.getItem(ADMIN_ACTIVE_QUOTATION_PRODUCT_KEY) === 'travel'
}

export type PaymentMethodKey = 'mpesa' | 'credit' | 'paystack' | 'cash'

export type PaymentOutcome = 'success' | 'failed' | 'pending'

export type PaymentStatusSession = {
    flow: PaymentStatusFlow
    invoiceId?: string
    checkoutRequestId?: string
    reference?: string
}

const PAYMENT_STATUS_SESSION_KEY = 'payment_status_session'
export const ADMIN_MOTOR_PURCHASE_STEP_KEY = 'admin_motor_purchase_step'
export const ADMIN_MOTOR_PURCHASE_PAYMENT_STEP = 3
export const ADMIN_MOTOR_PURCHASE_SUCCESS_STEP = 4

/** Admin travel purchase mini-stepper (KYC → Invoice → Payment → Success). */
export const ADMIN_TRAVEL_PURCHASE_STEP_KEY = 'admin_travel_purchase_step'
export const ADMIN_TRAVEL_PURCHASE_PAYMENT_STEP = 3
export const ADMIN_TRAVEL_PURCHASE_SUCCESS_STEP = 4

const MOTOR_GUEST_RECEIPT_STEP = 8
const MOTOR_AUTH_RECEIPT_STEP = 6
const MARINE_RECEIPT_STEP = 8
const TRAVEL_GUEST_RECEIPT_STEP = 8
const TRAVEL_AUTH_RECEIPT_STEP = 6

export function storePaymentStatusSession(payload: PaymentStatusSession): void {
    sessionStorage.setItem(PAYMENT_STATUS_SESSION_KEY, JSON.stringify(payload))
}

export function readPaymentStatusSession(): PaymentStatusSession | null {
    const raw = sessionStorage.getItem(PAYMENT_STATUS_SESSION_KEY)
    if (!raw) return null
    try {
        const parsed = JSON.parse(raw) as PaymentStatusSession
        if (
            parsed?.flow === 'motor' ||
            parsed?.flow === 'marine' ||
            parsed?.flow === 'travel' ||
            parsed?.flow === 'admin'
        ) {
            return parsed
        }
        return null
    } catch {
        return null
    }
}

export function patchPaymentStatusSession(partial: Partial<PaymentStatusSession>): void {
    const current = readPaymentStatusSession()
    storePaymentStatusSession({
        flow: partial.flow ?? current?.flow ?? 'motor',
        invoiceId: partial.invoiceId ?? current?.invoiceId,
        checkoutRequestId: partial.checkoutRequestId ?? current?.checkoutRequestId,
        reference: partial.reference ?? current?.reference,
    })
}

export function getPaymentStatusPath(method: PaymentMethodKey, outcome: PaymentOutcome): string {
    const isAdmin = readPaymentStatusSession()?.flow === 'admin'

    if (method === 'mpesa' && outcome === 'success') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_MPESA_SUCCESS : EROUTES.PAYMENT_MPESA_SUCCESS
    }
    if (method === 'mpesa' && outcome === 'failed') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_MPESA_FAILED : EROUTES.PAYMENT_MPESA_FAILED
    }
    if (method === 'credit' && outcome === 'success') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CREDIT_SUCCESS : EROUTES.PAYMENT_CREDIT_SUCCESS
    }
    if (method === 'credit' && outcome === 'pending') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CREDIT_PENDING : EROUTES.PAYMENT_CREDIT_PENDING
    }
    if (method === 'credit' && outcome === 'failed') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CREDIT_FAILED : EROUTES.PAYMENT_CREDIT_FAILED
    }
    if (method === 'paystack' && outcome === 'success') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_PAYSTACK_SUCCESS : EROUTES.PAYMENT_PAYSTACK_SUCCESS
    }
    if (method === 'cash' && outcome === 'pending') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CASH_PENDING : EROUTES.PAYMENT_CASH_PENDING
    }
    if (method === 'cash' && outcome === 'success') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CASH_SUCCESS : EROUTES.PAYMENT_CASH_SUCCESS
    }
    return isAdmin ? EROUTES.ADMIN_PAYMENT_PAYSTACK_FAILED : EROUTES.PAYMENT_PAYSTACK_FAILED
}

/** Return/checking page for a method - admin stays under dashboard Layout. */
export function getPaymentReturnPath(method: PaymentMethodKey): string {
    const isAdmin = readPaymentStatusSession()?.flow === 'admin'
    if (method === 'mpesa') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_MPESA_RETURN : EROUTES.PAYMENT_MPESA_RETURN
    }
    if (method === 'credit') {
        return isAdmin ? EROUTES.ADMIN_PAYMENT_CREDIT_RETURN : EROUTES.PAYMENT_CREDIT_RETURN
    }
    return isAdmin ? EROUTES.ADMIN_PAYMENT_PAYSTACK_RETURN : EROUTES.PAYMENT_PAYSTACK_RETURN
}

/** URL of the payment step the user came from (Try again). */
export function getPaymentRetryUrl(flow?: PaymentStatusFlow): string {
    if (flow === 'admin') {
        return isAdminTravelPaymentActive()
            ? EROUTES.TRAVEL_QUOTATION_PURCHASE
            : EROUTES.MOTOR_QUOTATION_PURCHASE
    }
    if (flow === 'marine') return `/${EPREFIX.CUSTOMER}${EROUTES.MARINE}`
    if (flow === 'travel') return `/${EPREFIX.CUSTOMER}${EROUTES.TRAVEL}`
    return `/${EPREFIX.CUSTOMER}${EROUTES.MOTOR}`
}

/**
 * Jump to the existing receipt UI (SuccessPurchase stepper step).
 * This is not a new route - we set the stepper index then go back to the purchase URL.
 */
export function goToReceipt(navigate: NavigateFunction, isAuthenticated: boolean): void {
    const session = readPaymentStatusSession()
    const flow = session?.flow ?? 'motor'

    if (flow === 'admin') {
        if (isAdminTravelPaymentActive()) {
            sessionStorage.setItem(
                ADMIN_TRAVEL_PURCHASE_STEP_KEY,
                String(ADMIN_TRAVEL_PURCHASE_SUCCESS_STEP),
            )
            navigate(EROUTES.TRAVEL_QUOTATION_PURCHASE)
            return
        }
        sessionStorage.setItem(
            ADMIN_MOTOR_PURCHASE_STEP_KEY,
            String(ADMIN_MOTOR_PURCHASE_SUCCESS_STEP),
        )
        navigate(EROUTES.MOTOR_QUOTATION_PURCHASE)
        return
    }

    if (flow === 'marine') {
        useStepperStore.getState().setStep('marine', MARINE_RECEIPT_STEP)
        navigate(`/${EPREFIX.CUSTOMER}${EROUTES.MARINE}`)
        return
    }

    if (flow === 'travel') {
        const receiptStep = isAuthenticated
            ? TRAVEL_AUTH_RECEIPT_STEP
            : TRAVEL_GUEST_RECEIPT_STEP
        useStepperStore.getState().setStep('travel', receiptStep)
        navigate(`/${EPREFIX.CUSTOMER}${EROUTES.TRAVEL}`)
        return
    }

    const receiptStep = isAuthenticated ? MOTOR_AUTH_RECEIPT_STEP : MOTOR_GUEST_RECEIPT_STEP
    useStepperStore.getState().setStep('motor', receiptStep)
    navigate(`/${EPREFIX.CUSTOMER}${EROUTES.MOTOR}`)
}

export function goToPaymentRetry(navigate: NavigateFunction): void {
    const session = readPaymentStatusSession()
    const flow = session?.flow ?? 'motor'
    if (flow === 'admin') {
        if (isAdminTravelPaymentActive()) {
            sessionStorage.setItem(
                ADMIN_TRAVEL_PURCHASE_STEP_KEY,
                String(ADMIN_TRAVEL_PURCHASE_PAYMENT_STEP),
            )
        } else {
            sessionStorage.setItem(
                ADMIN_MOTOR_PURCHASE_STEP_KEY,
                String(ADMIN_MOTOR_PURCHASE_PAYMENT_STEP),
            )
        }
    }
    navigate(getPaymentRetryUrl(flow))
}
