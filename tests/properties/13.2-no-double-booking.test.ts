/**
 * tests/properties/13.2-no-double-booking.test.ts
 *
 * Property: No double-booking
 * For any doctor, date, and time slot, two appointments with overlapping
 * (scheduled_at, end_at) windows cannot both exist without hasDoubleBooking
 * detecting it.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { windowsOverlap, hasDoubleBooking, type TimeWindow } from '../../lib/appointment-logic'

// ─── Arbitraries ─────────────────────────────────────────────────────────────

/** A realistic appointment window: start ∈ [2025-01-01, 2026-12-31], duration 15–120 min */
const windowArb = fc.record({
  startMs:     fc.integer({ min: 1_735_689_600_000, max: 1_798_761_600_000 }),  // 2025-01-01 → 2027-01-01
  durationMin: fc.integer({ min: 15, max: 120 }),
}).map(({ startMs, durationMin }) => ({
  start: new Date(startMs),
  end:   new Date(startMs + durationMin * 60_000),
}))

const doctorIdArb = fc.uuid()

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('13.2 — No Double-Booking', () => {
  it('windowsOverlap is commutative: overlap(a,b) = overlap(b,a)', () => {
    fc.assert(
      fc.property(windowArb, windowArb, (a, b) => {
        expect(windowsOverlap(a, b)).toBe(windowsOverlap(b, a))
      })
    )
  })

  it('a window always overlaps with itself', () => {
    fc.assert(
      fc.property(windowArb, (w) => {
        expect(windowsOverlap(w, w)).toBe(true)
      })
    )
  })

  it('non-overlapping windows: end of a ≤ start of b → no overlap', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_735_689_600_000, max: 1_798_761_600_000 }),
        fc.integer({ min: 15, max: 120 }),
        fc.integer({ min: 0, max: 120 }),
        (baseMs, durMin, gapMin) => {
          const a: TimeWindow = { start: new Date(baseMs), end: new Date(baseMs + durMin * 60_000) }
          const b: TimeWindow = {
            start: new Date(baseMs + durMin * 60_000 + gapMin * 60_000),
            end:   new Date(baseMs + durMin * 60_000 + gapMin * 60_000 + durMin * 60_000),
          }
          // b starts exactly at or after a ends → should NOT overlap
          expect(windowsOverlap(a, b)).toBe(false)
        }
      )
    )
  })

  it('two overlapping appointments for the same doctor are always detected', () => {
    fc.assert(
      fc.property(
        doctorIdArb,
        fc.integer({ min: 1_735_689_600_000, max: 1_798_761_600_000 }),
        fc.integer({ min: 30, max: 60 }),
        fc.integer({ min: 1, max: 15 }),  // overlap offset — must be < duration
        (doctorId, startMs, durMin, offsetMin) => {
          const w1: TimeWindow = { start: new Date(startMs), end: new Date(startMs + durMin * 60_000) }
          // w2 starts offsetMin into w1 — guaranteed overlap
          const w2Start = startMs + offsetMin * 60_000
          const w2: TimeWindow = { start: new Date(w2Start), end: new Date(w2Start + durMin * 60_000) }

          const result = hasDoubleBooking([
            { doctor_id: doctorId, window: w1 },
            { doctor_id: doctorId, window: w2 },
          ])
          expect(result).toBe(true)
        }
      )
    )
  })

  it('overlapping windows for different doctors are NOT double-bookings', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_735_689_600_000, max: 1_798_761_600_000 }),
        fc.integer({ min: 30, max: 60 }),
        (startMs, durMin) => {
          const w: TimeWindow = { start: new Date(startMs), end: new Date(startMs + durMin * 60_000) }
          const result = hasDoubleBooking([
            { doctor_id: 'doctor-A', window: w },
            { doctor_id: 'doctor-B', window: w },
          ])
          expect(result).toBe(false)
        }
      )
    )
  })
})
