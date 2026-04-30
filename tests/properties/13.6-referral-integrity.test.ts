/**
 * tests/properties/13.6-referral-integrity.test.ts
 *
 * Property: Referral integrity
 * referring_doctor_id ≠ referred_to_doctor_id for all referrals;
 * both doctor IDs must exist in the doctors table.
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { isSelfReferral, bothDoctorsExist, isValidReferral } from '../../lib/referral-logic'

const doctorIdArb = fc.uuid()

/** At least 2 distinct doctor IDs */
const doctorPoolArb = fc.array(fc.uuid(), { minLength: 2, maxLength: 20 })
  .map((ids) => [...new Set(ids)])
  .filter((ids) => ids.length >= 2)

describe('13.6 — Referral Integrity', () => {
  it('self-referral (same doctor on both ends) is always detected', () => {
    fc.assert(
      fc.property(doctorIdArb, (id) => {
        expect(isSelfReferral({ referring_doctor_id: id, referred_to_doctor_id: id })).toBe(true)
      })
    )
  })

  it('different doctors are never self-referrals', () => {
    fc.assert(
      fc.property(doctorIdArb, doctorIdArb, (a, b) => {
        fc.pre(a !== b)
        expect(isSelfReferral({ referring_doctor_id: a, referred_to_doctor_id: b })).toBe(false)
      })
    )
  })

  it('both doctors must exist in the doctors pool', () => {
    fc.assert(
      fc.property(doctorPoolArb, (pool) => {
        const [a, b]     = pool
        const doctorSet  = new Set(pool)
        const referral   = { referring_doctor_id: a, referred_to_doctor_id: b }
        expect(bothDoctorsExist(referral, doctorSet)).toBe(true)
      })
    )
  })

  it('referral with unknown doctor ID fails bothDoctorsExist', () => {
    fc.assert(
      fc.property(doctorPoolArb, fc.uuid(), (pool, unknownId) => {
        fc.pre(!pool.includes(unknownId))
        const doctorSet = new Set(pool)
        const referral  = { referring_doctor_id: pool[0], referred_to_doctor_id: unknownId }
        expect(bothDoctorsExist(referral, doctorSet)).toBe(false)
      })
    )
  })

  it('isValidReferral requires non-self + both existing', () => {
    fc.assert(
      fc.property(doctorPoolArb, (pool) => {
        const uniquePool = [...new Set(pool)]
        fc.pre(uniquePool.length >= 2)
        const [a, b]    = uniquePool
        const doctorSet = new Set(uniquePool)

        // Valid referral
        expect(isValidReferral({ referring_doctor_id: a, referred_to_doctor_id: b }, doctorSet)).toBe(true)

        // Self-referral
        expect(isValidReferral({ referring_doctor_id: a, referred_to_doctor_id: a }, doctorSet)).toBe(false)
      })
    )
  })

  it('empty doctor pool always fails bothDoctorsExist', () => {
    fc.assert(
      fc.property(doctorIdArb, doctorIdArb, (a, b) => {
        expect(bothDoctorsExist({ referring_doctor_id: a, referred_to_doctor_id: b }, new Set())).toBe(false)
      })
    )
  })
})
