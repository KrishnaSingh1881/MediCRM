import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * POST /api/billing
 * Task 11.5 — validate admin/receptionist JWT, insert bills + bill_items,
 * insert interaction row, call notifyPatient(billing_alert).
 */

const itemSchema = z.object({
  description: z.string().min(1),
  quantity:    z.number().int().positive(),
  unit_price:  z.number().nonnegative(),
})
const schema = z.object({
  patient_id:     z.string().uuid(),
  appointment_id: z.string().uuid().optional().nullable(),
  due_date:       z.string().min(1),
  notes:          z.string().optional().nullable(),
  items:          z.array(itemSchema).min(1, 'At least one item required'),
})

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Role check
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!['admin', 'receptionist'].includes(profile?.role ?? '')) {
      return NextResponse.json({ error: 'Forbidden — admin or receptionist only' }, { status: 403 })
    }

    const body = await request.json()
    const result = schema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })
    const data = result.data

    const total_amount = data.items.reduce((s, it) => s + it.quantity * it.unit_price, 0)

    // Generate invoice number: INV-YYYYMMDD-XXXX
    const invoiceNum = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`

    // Insert bill
    const { data: bill, error: billError } = await supabase.from('bills').insert({
      patient_id:      data.patient_id,
      appointment_id:  data.appointment_id ?? null,
      invoice_number:  invoiceNum,
      total_amount,
      paid_amount:     0,
      status:          'pending',
      due_date:        data.due_date,
      notes:           data.notes ?? null,
      created_by:      user.id,
    }).select().single()

    if (billError) return NextResponse.json({ error: billError.message }, { status: 500 })

    // Insert bill_items
    const { error: itemsError } = await supabase.from('bill_items').insert(
      data.items.map((it) => ({
        bill_id:     bill.id,
        description: it.description,
        quantity:    it.quantity,
        unit_price:  it.unit_price,
        total:       it.quantity * it.unit_price,
      }))
    )
    if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 500 })

    // Interaction row (fire-and-forget)
    supabase.from('interactions').insert({
      patient_id:   data.patient_id,
      type:         'billing',
      title:        `Invoice ${invoiceNum} Created`,
      description:  `Total: ₹${total_amount.toLocaleString('en-IN')}`,
      triggered_by: user.id,
    }).then(() => null)

    // Notify patient (fire-and-forget)
    import('@/lib/notifications').then(({ notifyPatient }) => {
      notifyPatient({
        patient_id: data.patient_id,
        type: 'billing_alert',
        data: {
          amount_due:     total_amount,
          due_date:       data.due_date,
          bill_reference: invoiceNum,
        },
      })
    })

    return NextResponse.json({ ok: true, bill_id: bill.id, invoice_number: invoiceNum }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/billing]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
