/**
 * lib/appointment-logic.ts
 * Pure appointment business-logic functions — no I/O, no Supabase.
 */

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'no_show' | 'cancelled'

export interface TimeWindow {
  start: Date  // scheduled_at
  end:   Date  // scheduled_at + duration
}

/**
 * Returns true if two time windows overlap.
 * Uses a strict overlap check: [a.start, a.end) ∩ [b.start, b.end) ≠ ∅
 */
export function windowsOverlap(a: TimeWindow, b: TimeWindow): boolean {
  return a.start < b.end && b.start < a.end
}

/**
 * Returns true if the given set of appointments contains any two
 * that overlap for the same doctor.
 */
export function hasDoubleBooking(
  appointments: Array<{ doctor_id: string; window: TimeWindow }>
): boolean {
  for (let i = 0; i < appointments.length; i++) {
    for (let j = i + 1; j < appointments.length; j++) {
      const a = appointments[i]
      const b = appointments[j]
      if (a.doctor_id === b.doctor_id && windowsOverlap(a.window, b.window)) {
        return true
      }
    }
  }
  return false
}

// ─── Status progression ──────────────────────────────────────────────────────

/**
 * Valid forward transitions in the appointment lifecycle.
 * Any transition NOT in this map is considered invalid.
 */
const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [],
  no_show:   [],
  cancelled: [],
}

/**
 * Returns true if transitioning from `from` to `to` is a valid forward move.
 */
export function isValidStatusTransition(
  from: AppointmentStatus,
  to:   AppointmentStatus
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

// ─── Slot generation ─────────────────────────────────────────────────────────

export interface Slot {
  start: Date
  end:   Date
}

/**
 * Generate available time slots for a doctor on a given day.
 * Excludes slots that overlap with any existing appointment.
 *
 * @param dayStart        Start of working day (e.g. 09:00)
 * @param dayEnd          End of working day (e.g. 17:00)
 * @param slotDuration    Minutes per slot (e.g. 30)
 * @param bufferMinutes   Gap between slots (e.g. 5)
 * @param existing        Existing appointment windows for this doctor on this day
 */
export function getDoctorAvailableSlots(
  dayStart:      Date,
  dayEnd:        Date,
  slotDuration:  number,
  bufferMinutes: number,
  existing:      TimeWindow[]
): Slot[] {
  const slots: Slot[] = []
  const stepMs = (slotDuration + bufferMinutes) * 60_000
  let cursor   = dayStart.getTime()

  while (cursor + slotDuration * 60_000 <= dayEnd.getTime()) {
    const slotStart = new Date(cursor)
    const slotEnd   = new Date(cursor + slotDuration * 60_000)
    const candidate: TimeWindow = { start: slotStart, end: slotEnd }

    const blocked = existing.some((w) => windowsOverlap(candidate, w))
    if (!blocked) slots.push({ start: slotStart, end: slotEnd })

    cursor += stepMs
  }

  return slots
}
