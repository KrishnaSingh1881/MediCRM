import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { format, addDays } from 'date-fns'

/**
 * GET /api/cron/follow-up-reminders
 * Task 8.4 — Called by Vercel Cron at 09:00 IST daily.
 *
 * Validates CRON_SECRET header, queries follow_ups for tomorrow's
 * pending entries, fires notifyPatient(follow_up_reminder) for each,
 * then marks reminder_sent = true.
 */
export async function GET(request: Request) {
  const secret = request.headers.get('x-cron-secret')
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = await createSupabaseServerClient()
    const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')

    const { data: followUps, error } = await supabase
      .from('follow_ups')
      .select('id, patient_id, doctor_id, reason, scheduled_date, doctor:doctors(profile:profiles(full_name))')
      .eq('scheduled_date', tomorrow)
      .eq('status', 'pending')
      .eq('reminder_sent', false)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!followUps || followUps.length === 0) {
      return NextResponse.json({ ok: true, processed: 0, message: 'No follow-ups due tomorrow' })
    }

    const { notifyPatient } = await import('@/lib/notifications')

    const results = await Promise.allSettled(
      followUps.map(async (fu: any) => {
        try {
          await notifyPatient({
            patient_id: fu.patient_id,
            type: 'follow_up_reminder',
            data: {
              reason:        fu.reason,
              scheduled_date: fu.scheduled_date,
              doctor_name:   fu.doctor?.profile?.full_name ?? 'your doctor',
            },
          })
          // Mark reminder sent
          await supabase.from('follow_ups').update({ reminder_sent: true }).eq('id', fu.id)
          return { id: fu.id, ok: true }
        } catch (err) {
          return { id: fu.id, ok: false, error: String(err) }
        }
      })
    )

    const processed  = results.filter((r) => r.status === 'fulfilled' && (r.value as any).ok).length
    const failed     = results.length - processed

    return NextResponse.json({ ok: true, processed, failed, total: followUps.length })
  } catch (err) {
    console.error('[CRON follow-up-reminders]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
