import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * POST /api/payments  — Task 11.8
 *
 * 1. Validate JWT
 * 2. Insert payment row
 * 3. Update bills.paid_amount
 * 4. Recalculate bill status (paid / partial / pending)
 * 5. Insert interaction row
 * 6. If status=paid → notifyPatient(billing_alert) confirming payment
 *
 * Atomicity: Supabase doesn't expose raw transactions via JS SDK,
 * so we use a Postgres function / RPC if available, otherwise sequential
 * steps with compensating rollback on error.
 */

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

const schema = z.object({
  bill_id:          z.string().uuid(),
  amount:           z.number().positive(),
  payment_method:   z.string().min(1),
  reference_number: z.string().optional().nullable(),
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

    // Fetch current bill
    const { data: bill, error: billFetchError } = await supabaseAdmin
      .from('bills')
      .select('id, patient_id, total_amount, paid_amount, status, invoice_number')
      .eq('id', data.bill_id)
      .single()

    if (billFetchError || !bill) return NextResponse.json({ error: 'Bill not found' }, { status: 404 })

    const remaining = bill.total_amount - bill.paid_amount
    if (data.amount > remaining + 0.001) {
      return NextResponse.json({ error: `Amount exceeds remaining balance of ₹${remaining.toFixed(2)}` }, { status: 422 })
    }

    // 1. Insert payment
    const { data: payment, error: payError } = await supabaseAdmin.from('payments').insert({
      bill_id:          data.bill_id,
      amount:           data.amount,
      payment_method:   data.payment_method,
      reference_number: data.reference_number ?? null,
      paid_at:          new Date().toISOString(),
      recorded_by:      user.id,
    }).select().single()

    if (payError) return NextResponse.json({ error: payError.message }, { status: 500 })

    // 2. Update paid_amount & status
    const newPaid   = bill.paid_amount + data.amount
    const newStatus = newPaid >= bill.total_amount - 0.001
      ? 'paid'
      : newPaid > 0 ? 'partial' : 'pending'

    const { error: updateError } = await supabaseAdmin
      .from('bills')
      .update({ paid_amount: newPaid, status: newStatus })
      .eq('id', data.bill_id)

    if (updateError) {
      // Compensate: delete payment just inserted
      await supabaseAdmin.from('payments').delete().eq('id', payment.id)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // 3. Interaction row (fire-and-forget)
    supabaseAdmin.from('interactions').insert({
      patient_id:   bill.patient_id,
      type:         'billing',
      title:        `Payment Recorded — ${bill.invoice_number}`,
      description:  `₹${data.amount.toLocaleString('en-IN')} via ${data.payment_method}`,
      triggered_by: user.id,
    }).then(() => null)

    // 4. If fully paid → notify (fire-and-forget)
    if (newStatus === 'paid') {
      import('@/lib/notifications').then(({ notifyPatient }) => {
        notifyPatient({
          patient_id: bill.patient_id,
          type: 'billing_alert',
          data: {
            amount_due:     0,
            due_date:       new Date().toISOString().slice(0, 10),
            bill_reference: bill.invoice_number,
            subject:        `Payment Confirmed — Invoice ${bill.invoice_number} fully paid`,
          },
        })
      })
    }

    return NextResponse.json({ ok: true, payment_id: payment.id, new_status: newStatus }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/payments]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
