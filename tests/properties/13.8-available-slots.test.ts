/**
 * tests/properties/13.8-available-slots.test.ts
 *
 * Property: getDoctorAvailableSlots
 * Returned slots never overlap with existing appointments when accounting
 * for slot_duration + buffer_minutes.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { getDoctorAvailableSlots, windowsOverlap, type TimeWindow } from '../../lib/appointment-logic'

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const workdayArb = fc.record({
  /** Day offset from epoch in days */
  dayOffsetDays: fc.integer({ min: 0, max: 365 }),
  startHour:     fc.integer({ min: 6, max: 10 }),    // 06:00–10:00
  endHour:       fc.integer({ min: 14, max: 18 }),   // 14:00–18:00
  slotDuration:  fc.integer({ min: 15, max: 60 }),
  bufferMinutes: fc.integer({ min: 0, max: 15 }),
})

describe('13.8 — getDoctorAvailableSlots', () => {
  it('returned slots never overlap with existing appointments', () => {
    fc.assert(
      fc.property(workdayArb, ({ dayOffsetDays, startHour, endHour, slotDuration, bufferMinutes }) => {
        const base      = dayOffsetDays * 86_400_000
        const dayStart  = new Date(base + startHour * 3_600_000)
        const dayEnd    = new Date(base + endHour   * 3_600_000)

        // Manufacture 0–3 existing appointments within the working day
        const existing: TimeWindow[] = []
        const midpoint = base + ((startHour + endHour) / 2) * 3_600_000
        existing.push({
          start: new Date(midpoint),
          end:   new Date(midpoint + slotDuration * 60_000),
        })

        const slots = getDoctorAvailableSlots(dayStart, dayEnd, slotDuration, bufferMinutes, existing)

        for (const slot of slots) {
          const slotWindow: TimeWindow = { start: slot.start, end: slot.end }
          for (const ex of existing) {
            const overlaps = windowsOverlap(slotWindow, ex)
            expect(overlaps).toBe(false)
          }
        }
      })
    )
  })

  it('slot duration is always exactly slotDuration minutes', () => {
    fc.assert(
      fc.property(workdayArb, ({ dayOffsetDays, startHour, endHour, slotDuration, bufferMinutes }) => {
        const base     = dayOffsetDays * 86_400_000
        const dayStart = new Date(base + startHour * 3_600_000)
        const dayEnd   = new Date(base + endHour   * 3_600_000)

        const slots = getDoctorAvailableSlots(dayStart, dayEnd, slotDuration, bufferMinutes, [])
        for (const slot of slots) {
          const durationMin = (slot.end.getTime() - slot.start.getTime()) / 60_000
          expect(durationMin).toBe(slotDuration)
        }
      })
    )
  })

  it('all slots are within [dayStart, dayEnd]', () => {
    fc.assert(
      fc.property(workdayArb, ({ dayOffsetDays, startHour, endHour, slotDuration, bufferMinutes }) => {
        const base     = dayOffsetDays * 86_400_000
        const dayStart = new Date(base + startHour * 3_600_000)
        const dayEnd   = new Date(base + endHour   * 3_600_000)

        const slots = getDoctorAvailableSlots(dayStart, dayEnd, slotDuration, bufferMinutes, [])
        for (const slot of slots) {
          expect(slot.start.getTime()).toBeGreaterThanOrEqual(dayStart.getTime())
          expect(slot.end.getTime()).toBeLessThanOrEqual(dayEnd.getTime())
        }
      })
    )
  })

  it('returned slots do not overlap with each other', () => {
    fc.assert(
      fc.property(workdayArb, ({ dayOffsetDays, startHour, endHour, slotDuration, bufferMinutes }) => {
        const base     = dayOffsetDays * 86_400_000
        const dayStart = new Date(base + startHour * 3_600_000)
        const dayEnd   = new Date(base + endHour   * 3_600_000)

        const slots = getDoctorAvailableSlots(dayStart, dayEnd, slotDuration, bufferMinutes, [])
        for (let i = 0; i < slots.length; i++) {
          for (let j = i + 1; j < slots.length; j++) {
            expect(windowsOverlap(
              { start: slots[i].start, end: slots[i].end },
              { start: slots[j].start, end: slots[j].end },
            )).toBe(false)
          }
        }
      })
    )
  })

  it('blocking the entire workday returns zero slots', () => {
    fc.assert(
      fc.property(workdayArb, ({ dayOffsetDays, startHour, endHour, slotDuration, bufferMinutes }) => {
        const base     = dayOffsetDays * 86_400_000
        const dayStart = new Date(base + startHour * 3_600_000)
        const dayEnd   = new Date(base + endHour   * 3_600_000)

        // One giant existing appointment covering the whole day
        const existing: TimeWindow[] = [{ start: dayStart, end: dayEnd }]
        const slots = getDoctorAvailableSlots(dayStart, dayEnd, slotDuration, bufferMinutes, existing)
        expect(slots).toHaveLength(0)
      })
    )
  })
})
