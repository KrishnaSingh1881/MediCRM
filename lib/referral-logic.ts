/**
 * lib/referral-logic.ts
 * Pure referral integrity validation — no I/O.
 */

export interface Referral {
  referring_doctor_id:  string
  referred_to_doctor_id: string
}

/**
 * Returns true if the referral is self-referral (same doctor on both ends).
 */
export function isSelfReferral(referral: Referral): boolean {
  return referral.referring_doctor_id === referral.referred_to_doctor_id
}

/**
 * Returns true if both doctor IDs exist in the provided doctors set.
 */
export function bothDoctorsExist(referral: Referral, doctorIds: Set<string>): boolean {
  return doctorIds.has(referral.referring_doctor_id) && doctorIds.has(referral.referred_to_doctor_id)
}

/**
 * Full referral integrity check: non-self + both exist.
 */
export function isValidReferral(referral: Referral, doctorIds: Set<string>): boolean {
  return !isSelfReferral(referral) && bothDoctorsExist(referral, doctorIds)
}
