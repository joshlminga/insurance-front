import { PaymentResultCard } from '@/app/payment/components/payment-result-card'
import {
  getPaymentStatusPath,
  patchPaymentStatusSession,
  readPaymentStatusSession,
} from '@/app/payment/payment-session'
import { fetchMotorCashPaymentStatus } from '@/app/payment/cash-payment'
import React from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

/**
 * Waiting page after cash proof is uploaded.
 * We poll the cash-status API until Finance marks the invoice paid.
 */
export const CashPendingPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectedRef = React.useRef(false)
  const [error, setError] = React.useState<string | null>(null)

  const invoiceId = React.useMemo(() => {
    const fromQuery = searchParams.get('invoice_id')?.trim()
    const fromSession = readPaymentStatusSession()?.invoiceId
    return fromQuery || fromSession || ''
  }, [searchParams])

  React.useEffect(() => {
    if (invoiceId) {
      patchPaymentStatusSession({ invoiceId })
    }
  }, [invoiceId])

  React.useEffect(() => {
    if (!invoiceId) {
      return
    }

    let cancelled = false

    const checkStatus = async () => {
      try {
        const status = await fetchMotorCashPaymentStatus(invoiceId)
        if (cancelled || redirectedRef.current) {
          return
        }
        if (status?.paid) {
          redirectedRef.current = true
          navigate(getPaymentStatusPath('cash', 'success'), { replace: true })
        }
      } catch {
        if (!cancelled) {
          setError('Could not check cash payment status. We will try again.')
        }
      }
    }

    void checkStatus()
    const timer = window.setInterval(() => {
      void checkStatus()
    }, 8000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [invoiceId, navigate])

  return (
    <PaymentResultCard
      variant="pending"
      methodLabel="Cash"
      title="Cash payment is waiting for Finance confirmation"
      description="We received your proof of payment. Cover is issued after Finance confirms the receipt."
      helperText={error ?? 'This page checks for confirmation automatically.'}
    >
      {!invoiceId ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          No invoice was found for this cash payment.
        </p>
      ) : null}
    </PaymentResultCard>
  )
}
