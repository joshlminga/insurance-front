import { describe, expect, it } from 'vitest'
import { creditPayerHandoffDecision } from './credit-payer'

describe('creditPayerHandoffDecision', () => {
  it('pays immediately when the logged-in user is the credit payer', () => {
    expect(
      creditPayerHandoffDecision({
        matches_authenticated_user: true,
        can_assign: false,
      })
    ).toBe('pay')
  })

  it('opens handoff when the user can assign a different payer', () => {
    expect(
      creditPayerHandoffDecision({
        matches_authenticated_user: false,
        can_assign: true,
      })
    ).toBe('handoff')
  })

  it('blocks checkout when the user does not match and cannot assign', () => {
    expect(
      creditPayerHandoffDecision({
        matches_authenticated_user: false,
        can_assign: false,
      })
    ).toBe('blocked')
  })
})
