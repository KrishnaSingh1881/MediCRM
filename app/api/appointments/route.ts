import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * POST /api/appointments
 * Task 6.8 — create appointment + interaction row + send confirmation notification.
 */

const schema = z.object({
  patient_id:   z.string().uuid(),
  doctor_id:    z.string().uuid(),
  scheduled_at: z.string().datetime(),
  end_at:       z.string().datetime(),
  type:         z.enum(['scheduled', 'walk_in', 'emergency', 'follow_up']),
  priority:     z.enum(['normal', 'urgent', 'critical']).default('normal'),
  reason:       z.string().optional(),
  notes:        z.string().optional(),
  status:       z.enum(['pending', 'confirmed']).default('pending'),
})

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const result = schema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })

    const data = result.data

    // Insert appointment
    const { data: appointment, error: apptError } = await supabase
      .from('appointments')
      .insert({
        patient_id:   data.patient_id,
        doctor_id:    data.doctor_id,
        scheduled_at: data.scheduled_at,
        end_at:       data.end_at,
        type:         data.type,
        status:       data.status,
        priority:     data.priority,
        reason:       data.reason ?? null,
        notes:        data.notes ?? null,
        created_by:   user.id,
      })
      .select()
      .single()

    if (apptError) return NextResponse.json({ error: apptError.message }, { status: 500 })

    // Insert interaction row (type=visit)
    await supabase.from('interactions').insert({
      patient_id:   data.patient_id,
      type:         'visit',
      title:        'Appointment Booked',
      description:  data.reason ?? data.type,
      triggered_by: user.id,
    })

    // Fire-and-forget: notify patient (import lazily to avoid bundle issues)
    try {
      const { notifyPatient } = await import('@/lib/notifications')
      await notifyPatient({ patient_id: data.patient_id, type: 'appointment_confirmation', data: { appointment_id: appointment.id } })
    } catch { /* Notification failure must not break the request */ }

    return NextResponse.json({ appointment }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/appointments]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
