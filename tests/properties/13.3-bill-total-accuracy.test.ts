/**
 * tests/properties/13.3-bill-total-accuracy.test.ts
 *
 * Property: Bill total accuracy
 * total_amount always equals SUM(quantity × unit_price) across all bill_items.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { computeBillTotal, type BillItem } from '../../lib/billing-logic'

const billItemArb = fc.record({
  quantity:   fc.integer({ min: 1, max: 100 }),
  unit_price: fc.float({ min: 0, max: 100_000, noNaN: true }),
}) satisfies fc.Arbitrary<BillItem>

const billItemsArb = fc.array(billItemArb, { minLength: 1, maxLength: 50 })

describe('13.3 — Bill Total Accuracy', () => {
  it('total equals sum of (quantity × unit_price) for any item list', () => {
    fc.assert(
      fc.property(billItemsArb, (items) => {
        const expected = items.reduce((s, it) => s + it.quantity * it.unit_price, 0)
        expect(computeBillTotal(items)).toBeCloseTo(expected, 6)
      })
    )
  })

  it('total is always ≥ 0 for non-negative prices and quantities', () => {
    fc.assert(
      fc.property(billItemsArb, (items) => {
        expect(computeBillTotal(items)).toBeGreaterThanOrEqual(0)
      })
    )
  })

  it('total is additive: combining two item lists gives sum of individual totals', () => {
    fc.assert(
      fc.property(billItemsArb, billItemsArb, (a, b) => {
        const totalA    = computeBillTotal(a)
        const totalB    = computeBillTotal(b)
        const combined  = computeBillTotal([...a, ...b])
        expect(combined).toBeCloseTo(totalA + totalB, 6)
      })
    )
  })

  it('a single item bill total equals quantity × unit_price', () => {
    fc.assert(
      fc.property(billItemArb, (item) => {
        const expected = item.quantity * item.unit_price
        expect(computeBillTotal([item])).toBeCloseTo(expected, 6)
      })
    )
  })

  it('zero-price items do not change the total', () => {
    fc.assert(
      fc.property(
        billItemsArb,
        fc.array(fc.record({ quantity: fc.integer({ min: 1, max: 100 }), unit_price: fc.constant(0) }), { minLength: 1, maxLength: 10 }),
        (items, zeroItems) => {
          const base     = computeBillTotal(items)
          const combined = computeBillTotal([...items, ...zeroItems])
          expect(combined).toBeCloseTo(base, 6)
        }
      )
    )
  })
})
