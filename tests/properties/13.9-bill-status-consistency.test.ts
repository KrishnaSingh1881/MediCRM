/**
 * tests/properties/13.9-bill-status-consistency.test.ts
 *
 * Property: Bill status consistency
 * - status = 'paid'    when paid_amount ≥ total_amount
 * - status = 'partial' when 0 < paid_amount < total_amount
 * - status = 'pending' when paid_amount = 0
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { computeBillStatus } from '../../lib/billing-logic'

const positiveArb = fc.float({ min: Math.fround(0.01), max: Math.fround(1_000_000), noNaN: true })

describe('13.9 — Bill Status Consistency', () => {
  it('paid_amount = 0 always yields "pending"', () => {
    fc.assert(
      fc.property(positiveArb, (total) => {
        expect(computeBillStatus(total, 0)).toBe('pending')
      })
    )
  })

  it('paid_amount = total_amount always yields "paid"', () => {
    fc.assert(
      fc.property(positiveArb, (total) => {
        expect(computeBillStatus(total, total)).toBe('paid')
      })
    )
  })

  it('paid_amount > total_amount yields "paid" (overpayment clamped to paid)', () => {
    fc.assert(
      fc.property(positiveArb, fc.float({ min: Math.fround(0.01), max: Math.fround(10_000), noNaN: true }), (total, extra) => {
        expect(computeBillStatus(total, total + extra)).toBe('paid')
      })
    )
  })

  it('0 < paid_amount < total_amount always yields "partial"', () => {
    fc.assert(
      fc.property(positiveArb, fc.float({ min: Math.fround(0.001), max: Math.fround(1), noNaN: true }), (total, fraction) => {
        fc.pre(fraction > 0 && fraction < 1)
        const paid = total * fraction
        fc.pre(paid > 0 && paid < total)
        expect(computeBillStatus(total, paid)).toBe('partial')
      })
    )
  })

  it('status is one of the three valid values', () => {
    fc.assert(
      fc.property(positiveArb, fc.float({ min: Math.fround(0), max: Math.fround(1_100_000), noNaN: true }), (total, paid) => {
        fc.pre(paid >= 0)
        const status = computeBillStatus(total, paid)
        expect(['pending', 'partial', 'paid']).toContain(status)
      })
    )
  })

  it('status is deterministic — same inputs always produce same output', () => {
    fc.assert(
      fc.property(positiveArb, fc.float({ min: Math.fround(0), max: Math.fround(1_100_000), noNaN: true }), (total, paid) => {
        fc.pre(paid >= 0)
        expect(computeBillStatus(total, paid)).toBe(computeBillStatus(total, paid))
      })
    )
  })
})
