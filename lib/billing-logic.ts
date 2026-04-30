/**
 * lib/billing-logic.ts
 * Pure billing business-logic functions — no I/O, no Supabase.
 * Extracted so property tests can exercise them without network.
 */

export interface BillItem {
  quantity:   number
  unit_price: number
}

export type BillStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled'

/**
 * Compute the grand total for a set of bill items.
 * total = SUM(quantity × unit_price)
 */
export function computeBillTotal(items: BillItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
}

/**
 * Derive the correct bill status from paid / total amounts.
 * - paid_amount = 0              → pending
 * - 0 < paid_amount < total     → partial
 * - paid_amount >= total         → paid
 */
export function computeBillStatus(totalAmount: number, paidAmount: number): BillStatus {
  if (paidAmount <= 0) return 'pending'
  if (paidAmount >= totalAmount) return 'paid'
  return 'partial'
}

/**
 * Apply a payment to a bill. Returns the new paid_amount.
 * Throws if amount exceeds the remaining balance.
 */
export function applyPayment(totalAmount: number, currentPaid: number, payment: number): number {
  const remaining = totalAmount - currentPaid
  if (payment > remaining + Number.EPSILON) {
    throw new RangeError(
      `Payment ₹${payment} exceeds remaining balance ₹${remaining.toFixed(2)}`
    )
  }
  return currentPaid + payment
}

/**
 * Apply multiple sequential payments. Returns final paid_amount.
 * Each payment must not exceed the remaining balance at that point.
 */
export function applyPayments(totalAmount: number, payments: number[]): number {
  return payments.reduce((paid, p) => applyPayment(totalAmount, paid, p), 0)
}
