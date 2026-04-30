import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * POST /api/prescriptions
 * Task 7.6 — doctor-only: inserts prescription + items, interaction row, notification.
 */

const medicineSchema = z.object({
  medicine_name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  duration: z.string().optional().default(''),
  instructions: z.string().optional().default(''),
})

const schema = z.object({
  patient_id:     z.string().uuid(),
  doctor_id:      z.string().uuid(),
  appointment_id: z.string().uuid().optional().nullable(),
  diagnosis:      z.string().min(1),
  valid_until:    z.string().optional().nullable(),
  notes:          z.string().optional().nullable(),
  medicines:      z.array(medicineSchema).min(1),
})

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Validate role is doctor
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!profile || !['doctor', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Only doctors can create prescriptions' }, { status: 403 })
    }

    const body = await request.json()
    const result = schema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })

    const data = result.data

    // 1. Insert prescription
    const { data: prescription, error: rxError } = await supabase
      .from('prescriptions')
      .insert({
        patient_id:     data.patient_id,
        doctor_id:      data.doctor_id,
        appointment_id: data.appointment_id ?? null,
        diagnosis:      data.diagnosis,
        valid_until:    data.valid_until ?? null,
        notes:          data.notes ?? null,
        status:         'active',
      })
      .select()
      .single()

    if (rxError) return NextResponse.json({ error: rxError.message }, { status: 500 })

    // 2. Insert prescription items
    const items = data.medicines.map((m) => ({
      prescription_id: prescription.id,
      medicine_name:   m.medicine_name,
      dosage:          m.dosage,
      frequency:       m.frequency,
      duration:        m.duration ?? '',
      instructions:    m.instructions ?? '',
    }))

    const { error: itemsError } = await supabase.from('prescription_items').insert(items)
    if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 500 })

    // 3. Interaction row
    await supabase.from('interactions').insert({
      patient_id:   data.patient_id,
      type:         'prescription',
      title:        `Prescription: ${data.diagnosis}`,
      description:  `${data.medicines.length} medicine(s) prescribed`,
      triggered_by: user.id,
    })

    // 4. Notify patient (fire-and-forget)
    try {
      const { notifyPatient } = await import('@/lib/notifications')
      await notifyPatient({
        patient_id: data.patient_id,
        type: 'prescription_issued',
        data: { prescription_id: prescription.id, diagnosis: data.diagnosis },
      })
    } catch { /* fail gracefully */ }

    return NextResponse.json({ prescription }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/prescriptions]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
