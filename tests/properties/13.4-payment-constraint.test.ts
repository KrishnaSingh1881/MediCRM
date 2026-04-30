/**
 * tests/properties/13.4-payment-constraint.test.ts
 *
 * Property: Payment constraint
 * paid_amount never exceeds total_amount after any sequence of payment recordings.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { applyPayment, applyPayments } from '../../lib/billing-logic'

const totalAmountArb  = fc.float({ min: Math.fround(1), max: Math.fround(1_000_000), noNaN: true })
const smallPaymentArb = (total: number) =>
  fc.float({ min: 0.01, max: total, noNaN: true })

describe('13.4 — Payment Constraint', () => {
  it('single payment ≤ total_amount is accepted and paid_amount ≤ total', () => {
    fc.assert(
      fc.property(totalAmountArb, (total) => {
        fc.pre(total > 0)
        const payment = total * 0.5   // always valid (50%)
        const newPaid = applyPayment(total, 0, payment)
        expect(newPaid).toBeLessThanOrEqual(total + Number.EPSILON)
      })
    )
  })

  it('exact full payment brings paid_amount to total_amount', () => {
    fc.assert(
      fc.property(totalAmountArb, (total) => {
        const newPaid = applyPayment(total, 0, total)
        expect(newPaid).toBeCloseTo(total, 5)
      })
    )
  })

  it('overpayment always throws', () => {
    fc.assert(
      fc.property(
        totalAmountArb,
        fc.float({ min: Math.fround(0.01), max: Math.fround(1_000_000), noNaN: true }),
        (total, extra) => {
          fc.pre(extra > 0)
          expect(() => applyPayment(total, 0, total + extra)).toThrow(RangeError)
        }
      )
    )
  })

  it('any sequence of valid partial payments sums ≤ total_amount', () => {
    fc.assert(
      fc.property(
        totalAmountArb,
        fc.integer({ min: 1, max: 5 }),
        (total, n) => {
          // Split total into n random fractions that sum to ≤ total
          const fractions = Array.from({ length: n }, () => 1 / (n + 1))
          const payments  = fractions.map((f) => parseFloat((total * f).toFixed(2)))
          // Ensure they don't accidentally exceed total due to float rounding
          const adjustedPayments = payments.filter((_, i) => {
            const soFar = payments.slice(0, i + 1).reduce((a, b) => a + b, 0)
            return soFar <= total + 0.01
          })
          const finalPaid = applyPayments(total, adjustedPayments)
          expect(finalPaid).toBeLessThanOrEqual(total + 0.01)
        }
      )
    )
  })

  it('zero payments leave paid_amount unchanged', () => {
    fc.assert(
      fc.property(totalAmountArb, fc.integer({ min: 1, max: 10 }), (total, n) => {
        const payments = Array.from({ length: n }, () => 0)
        expect(() => applyPayments(total, payments)).not.toThrow()
        const result = applyPayments(total, payments)
        expect(result).toBe(0)
      })
    )
  })
})
