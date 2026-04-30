import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * POST /api/feedback
 * Public endpoint (no auth) — uses service role to bypass RLS.
 * Inserts feedback row; if complaint is non-empty, sets complaint_status=open
 * and inserts an interaction row.
 */

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

const schema = z.object({
  appointment_id: z.string().uuid(),
  patient_id:     z.string().uuid(),
  rating:         z.number().int().min(1).max(5),
  comment:        z.string().optional().nullable(),
  complaint:      z.string().optional().nullable(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const result = schema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })

    const data = result.data

    // Guard: appointment must be completed
    const { data: appt } = await supabaseAdmin
      .from('appointments')
      .select('status')
      .eq('id', data.appointment_id)
      .single()

    if (!appt || appt.status !== 'completed') {
      return NextResponse.json({ error: 'Feedback only allowed for completed appointments' }, { status: 422 })
    }

    // Guard: no duplicate feedback
    const { data: existing } = await supabaseAdmin
      .from('feedback')
      .select('id')
      .eq('appointment_id', data.appointment_id)
      .single()

    if (existing) return NextResponse.json({ error: 'Feedback already submitted' }, { status: 409 })

    const hasComplaint = !!(data.complaint && data.complaint.trim())

    // Insert feedback row
    const { error: fbError } = await supabaseAdmin.from('feedback').insert({
      appointment_id:    data.appointment_id,
      patient_id:        data.patient_id,
      rating:            data.rating,
      comment:           data.comment ?? null,
      complaint:         hasComplaint ? data.complaint : null,
      complaint_status:  hasComplaint ? 'open' : 'none',
    })

    if (fbError) return NextResponse.json({ error: fbError.message }, { status: 500 })

    // If complaint: insert interaction row + update appointment complaint flag
    if (hasComplaint) {
      await Promise.all([
        supabaseAdmin.from('interactions').insert({
          patient_id:   data.patient_id,
          type:         'feedback',
          title:        'Complaint Raised',
          description:  data.complaint!.slice(0, 200),
          triggered_by: null,
        }),
        supabaseAdmin.from('appointments').update({ complaint_status: 'open' }).eq('id', data.appointment_id),
      ])
    }

    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/feedback]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
