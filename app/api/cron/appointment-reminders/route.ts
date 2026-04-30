import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { addHours } from 'date-fns'

/**
 * GET /api/cron/appointment-reminders
 * Task 8.5 — Called by Vercel Cron at 09:00 IST daily.
 *
 * Validates CRON_SECRET header, queries confirmed appointments
 * scheduled between now+23h and now+25h, fires notifyPatient(appointment_reminder).
 */
export async function GET(request: Request) {
  const secret = request.headers.get('x-cron-secret')
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = await createSupabaseServerClient()
    const now      = new Date()
    const windowStart = addHours(now, 23).toISOString()
    const windowEnd   = addHours(now, 25).toISOString()

    const { data: appointments, error } = await supabase
      .from('appointments')
      .select(`
        id, patient_id, scheduled_at, reason,
        doctor:doctors(profile:profiles(full_name), specialization)
      `)
      .eq('status', 'confirmed')
      .gte('scheduled_at', windowStart)
      .lte('scheduled_at', windowEnd)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!appointments || appointments.length === 0) {
      return NextResponse.json({ ok: true, processed: 0, message: 'No appointments in 24h window' })
    }

    const { notifyPatient } = await import('@/lib/notifications')

    const results = await Promise.allSettled(
      appointments.map(async (appt: any) => {
        try {
          await notifyPatient({
            patient_id: appt.patient_id,
            type: 'appointment_reminder',
            data: {
              scheduled_at: appt.scheduled_at,
              reason:       appt.reason,
              doctor_name:  appt.doctor?.profile?.full_name ?? 'your doctor',
              specialization: appt.doctor?.specialization,
            },
          })
          return { id: appt.id, ok: true }
        } catch (err) {
          return { id: appt.id, ok: false, error: String(err) }
        }
      })
    )

    const processed = results.filter((r) => r.status === 'fulfilled' && (r.value as any).ok).length

    return NextResponse.json({ ok: true, processed, failed: results.length - processed, total: appointments.length })
  } catch (err) {
    console.error('[CRON appointment-reminders]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
