import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FinanceCustomerConfirmDialog } from '@/app/admin/finance/components/FinanceCustomerConfirmDialog'
import { confirmFinanceCustomer } from '@/app/admin/finance/finance-customer'

vi.mock('@/app/admin/finance/finance-customer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/admin/finance/finance-customer')>()
  return { ...actual, confirmFinanceCustomer: vi.fn() }
})

const payer = { name: 'Agent Admin', email: 'agent@example.com', phone: '0700000000' }

function renderDialog(onConfirmed = vi.fn()) {
  render(
    <FinanceCustomerConfirmDialog
      open
      purchaseId="42"
      payer={payer}
      onOpenChange={() => undefined}
      onConfirmed={onConfirmed}
    />,
  )
  return onConfirmed
}

describe('FinanceCustomerConfirmDialog', () => {
  beforeEach(() => {
    vi.mocked(confirmFinanceCustomer).mockReset()
  })

  it('yes records the payer and shows the Finance identity summary', async () => {
    vi.mocked(confirmFinanceCustomer).mockResolvedValue({
      name: 'Agent Admin', email: 'agent@example.com', phone: '0700000000', tax_pin: 'A123456789B', id_type: 'NationalID', id_number: '12345678',
    })
    const onConfirmed = renderDialog()

    expect(screen.getByText('Record this payer as the customer in Acentria Finance?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, record payer' }))

    expect(confirmFinanceCustomer).toHaveBeenCalledWith('42', { record_payer_as_customer: true })
    expect(await screen.findByText('A123456789B')).toBeInTheDocument()
    expect(screen.getByText('12345678')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onConfirmed).toHaveBeenCalled()
  })

  it('no requires email or phone before calling the API', async () => {
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'No, enter the customer' }))
    await userEvent.clear(screen.getByLabelText('Email'))
    await userEvent.clear(screen.getByLabelText('Phone'))
    await userEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter the customer email or phone number.')
    expect(confirmFinanceCustomer).not.toHaveBeenCalled()
  })

  it('no shows the KYC mismatch message from the API', async () => {
    vi.mocked(confirmFinanceCustomer).mockRejectedValue({
      response: { data: { message: 'Seems this email has been used by another customer whose KRA Pin, ID Number is different from the one currently being entered' } },
    })
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'No, enter the customer' }))
    await userEvent.clear(screen.getByLabelText('Customer name'))
    await userEvent.type(screen.getByLabelText('Customer name'), 'Jane')
    await userEvent.clear(screen.getByLabelText('Phone'))
    await userEvent.click(screen.getByRole('button', { name: 'Save customer' }))

    await waitFor(() => expect(confirmFinanceCustomer).toHaveBeenCalledWith('42', {
      record_payer_as_customer: false,
      name: 'Jane',
      email: 'agent@example.com',
    }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Seems this email has been used by another customer')
  })
})
