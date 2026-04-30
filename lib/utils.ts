import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { supabase } from "@/lib/supabase/client"
import type { TimeSlot } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns an array of time slots for a specific doctor on a given date.
 * Slots that overlap with existing confirmed/pending appointments are marked unavailable.
 *
 * Task 5.4 — REQ-SCH-5, REQ-DOC-5
 */
export async function getDoctorAvailableSlots(
  doctorId: string,
  date: string // "YYYY-MM-DD"
): Promise<TimeSlot[]> {
  // 1. Get the day-of-week schedule
  const dayOfWeek = new Date(date).getDay()
  const { data: schedule } = await supabase
    .from('doctor_schedules')
    .select('*')
    .eq('doctor_id', doctorId)
    .eq('day_of_week', dayOfWeek)
    .eq('is_active', true)
    .single()

  if (!schedule) return []

  // 2. Get booked appointments for that day
  const dayStart = `${date}T00:00:00`
  const dayEnd   = `${date}T23:59:59`

  const { data: booked } = await supabase
    .from('appointments')
    .select('scheduled_at, end_at')
    .eq('doctor_id', doctorId)
    .gte('scheduled_at', dayStart)
    .lte('scheduled_at', dayEnd)
    .in('status', ['pending', 'confirmed'])

  const bookedWindows = (booked ?? []).map((a: any) => ({
    start: new Date(a.scheduled_at).getTime(),
    end:   new Date(a.end_at).getTime(),
  }))

  // 3. Generate all slots between start_time and end_time
  const [sh, sm] = schedule.start_time.split(':').map(Number)
  const [eh, em] = schedule.end_time.split(':').map(Number)
  const slotMs    = (schedule.slot_duration_minutes + schedule.buffer_minutes) * 60_000
  const startBase = new Date(date)
  startBase.setHours(sh, sm, 0, 0)
  const endBase = new Date(date)
  endBase.setHours(eh, em, 0, 0)

  const slots: TimeSlot[] = []
  let cursor = startBase.getTime()

  while (cursor + schedule.slot_duration_minutes * 60_000 <= endBase.getTime()) {
    const slotEnd = cursor + schedule.slot_duration_minutes * 60_000
    const overlaps = bookedWindows.some(
      (w) => cursor < w.end && slotEnd > w.start
    )
    const hh = String(new Date(cursor).getHours()).padStart(2, '0')
    const mm = String(new Date(cursor).getMinutes()).padStart(2, '0')
    slots.push({ time: `${hh}:${mm}`, available: !overlaps })
    cursor += slotMs
  }

  return slots
}
