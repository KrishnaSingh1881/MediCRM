import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * PATCH /api/appointments/[id]
 * Task 6.9 — enforce valid status transitions; send feedback request on completion.
 *
 * Valid transitions (REQ-APT-5):
 *   pending → confirmed | cancelled
 *   confirmed → completed | no_show | cancelled
 *   terminal states (completed, no_show, cancelled) → reject with 422
 */

type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'no_show' | 'cancelled'

const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [],
  no_show:   [],
  cancelled: [],
}

const schema = z.object({
  status:       z.enum(['pending', 'confirmed', 'completed', 'no_show', 'cancelled']).optional(),
  notes:        z.string().optional(),
  scheduled_at: z.string().datetime().optional(),
  end_at:       z.string().datetime().optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Fetch current appointment to validate transition
    const { data: current, error: fetchError } = await supabase
      .from('appointments')
      .select('status, patient_id, doctor_id')
      .eq('id', id)
      .single()

    if (fetchError || !current) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })

    const body = await request.json()
    const result = schema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })

    const updates = result.data

    // Validate status transition
    if (updates.status) {
      const allowed = VALID_TRANSITIONS[current.status as AppointmentStatus] ?? []
      if (!allowed.includes(updates.status as AppointmentStatus)) {
        return NextResponse.json(
          { error: `Invalid status transition: ${current.status} → ${updates.status}` },
          { status: 422 }
        )
      }
    }

    // Apply update
    const { data: updated, error: updateError } = await supabase
      .from('appointments')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

    // On completion: send feedback request email
    if (updates.status === 'completed') {
      try {
        const { notifyPatient } = await import('@/lib/notifications')
        await notifyPatient({
          patient_id: current.patient_id,
          type: 'general',
          data: {
            subject: 'How was your visit? Share your feedback',
            body: `Please share feedback for your recent appointment at /feedback/${id}`,
            feedback_link: `/feedback/${id}`,
          },
        })
      } catch { /* Notification failure must not break the request */ }
    }

    return NextResponse.json({ appointment: updated })
  } catch (err) {
    console.error('[PATCH /api/appointments/:id]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
