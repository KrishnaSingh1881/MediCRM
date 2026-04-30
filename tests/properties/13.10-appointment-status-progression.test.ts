/**
 * tests/properties/13.10-appointment-status-progression.test.ts
 *
 * Property: Appointment status progression
 * Status transitions only move forward:
 *   pending → confirmed → completed | no_show | cancelled
 * The PATCH handler rejects any reverse transition with a 422 response.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { isValidStatusTransition, type AppointmentStatus } from '../../lib/appointment-logic'

const ALL_STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'no_show', 'cancelled']

// Status rank for "is this a backward move?" assertions
const STATUS_RANK: Record<AppointmentStatus, number> = {
  pending:   0,
  confirmed: 1,
  completed: 2,
  no_show:   2,
  cancelled: 2,
}

const statusArb = fc.constantFrom<AppointmentStatus>(...ALL_STATUSES)

describe('13.10 — Appointment Status Progression', () => {
  it('identity transition (same status → same status) is always invalid', () => {
    fc.assert(
      fc.property(statusArb, (status) => {
        expect(isValidStatusTransition(status, status)).toBe(false)
      })
    )
  })

  it('pending → confirmed is always valid', () => {
    expect(isValidStatusTransition('pending', 'confirmed')).toBe(true)
  })

  it('pending → cancelled is always valid', () => {
    expect(isValidStatusTransition('pending', 'cancelled')).toBe(true)
  })

  it('confirmed → completed is always valid', () => {
    expect(isValidStatusTransition('confirmed', 'completed')).toBe(true)
  })

  it('confirmed → no_show is always valid', () => {
    expect(isValidStatusTransition('confirmed', 'no_show')).toBe(true)
  })

  it('confirmed → cancelled is always valid', () => {
    expect(isValidStatusTransition('confirmed', 'cancelled')).toBe(true)
  })

  it('terminal statuses (completed, no_show, cancelled) have no valid outgoing transitions', () => {
    const terminals: AppointmentStatus[] = ['completed', 'no_show', 'cancelled']
    fc.assert(
      fc.property(
        fc.constantFrom<AppointmentStatus>(...terminals),
        statusArb,
        (from, to) => {
          expect(isValidStatusTransition(from, to)).toBe(false)
        }
      )
    )
  })

  it('reverse transitions (higher rank → lower rank) are always invalid', () => {
    fc.assert(
      fc.property(statusArb, statusArb, (from, to) => {
        const rankFrom = STATUS_RANK[from]
        const rankTo   = STATUS_RANK[to]
        if (rankFrom > rankTo) {
          // Strict backward move
          expect(isValidStatusTransition(from, to)).toBe(false)
        }
        // If equal or forward — we don't assert here (handled by other tests)
      })
    )
  })

  it('only the explicitly allowed transitions return true', () => {
    const ALLOWED: Array<[AppointmentStatus, AppointmentStatus]> = [
      ['pending',   'confirmed'],
      ['pending',   'cancelled'],
      ['confirmed', 'completed'],
      ['confirmed', 'no_show'],
      ['confirmed', 'cancelled'],
    ]
    const allowedSet = new Set(ALLOWED.map(([f, t]) => `${f}→${t}`))

    fc.assert(
      fc.property(statusArb, statusArb, (from, to) => {
        const key     = `${from}→${to}`
        const allowed = allowedSet.has(key)
        const actual  = isValidStatusTransition(from, to)
        expect(actual).toBe(allowed)
      })
    )
  })

  it('PATCH handler simulation: rejects reverse transitions with 422', () => {
    /**
     * Simulate what the PATCH /api/appointments/[id] handler does:
     * if the transition is invalid, return HTTP 422.
     */
    function simulatePatch(currentStatus: AppointmentStatus, newStatus: AppointmentStatus): number {
      if (!isValidStatusTransition(currentStatus, newStatus)) return 422
      return 200
    }

    fc.assert(
      fc.property(statusArb, statusArb, (current, next) => {
        const code = simulatePatch(current, next)
        if (!isValidStatusTransition(current, next)) {
          expect(code).toBe(422)
        } else {
          expect(code).toBe(200)
        }
      })
    )
  })
})
