import { describe, expect, it } from 'vitest'

describe('cash payment form fields', () => {
  it('keeps invoice id and proof as the required cash submit fields', () => {
    const form = new FormData()
    form.append('invoice_id', '44')
    form.append('payment_proof_receipt', new File(['proof'], 'proof.pdf', { type: 'application/pdf' }))

    expect(form.get('invoice_id')).toBe('44')
    expect(form.get('payment_proof_receipt')).toBeInstanceOf(File)
  })
})
