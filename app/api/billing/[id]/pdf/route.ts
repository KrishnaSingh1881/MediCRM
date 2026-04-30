import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import InvoicePDF from '@/components/modules/billing/InvoicePDF'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

interface Params { params: { id: string } }

/**
 * GET /api/billing/[id]/pdf  — Task 11.7
 * Fetch bill + items + payments + patient, render InvoicePDF, stream as application/pdf.
 */
export async function GET(request: Request, { params }: Params) {
  try {
    // Auth check
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Fetch bill + items + payments + patient (service-role for full access)
    const [billRes, itemsRes, paymentsRes] = await Promise.all([
      supabaseAdmin.from('bills')
        .select('*, patient:patients(*, profile:profiles(full_name, email, phone, address))')
        .eq('id', params.id).single(),
      supabaseAdmin.from('bill_items').select('*').eq('bill_id', params.id),
      supabaseAdmin.from('payments').select('*').eq('bill_id', params.id).order('paid_at'),
    ])

    if (billRes.error || !billRes.data) return NextResponse.json({ error: 'Bill not found' }, { status: 404 })

    const bill     = billRes.data as any
    const items    = (itemsRes.data ?? []) as any[]
    const payments = (paymentsRes.data ?? []) as any[]
    const patient  = bill.patient?.profile ?? { full_name: 'Unknown' }

    const pdfBuffer = await renderToBuffer(
      React.createElement(InvoicePDF, {
        bill: {
          id:             bill.id,
          invoice_number: bill.invoice_number,
          created_at:     bill.created_at,
          due_date:       bill.due_date,
          status:         bill.status,
          total_amount:   bill.total_amount,
          paid_amount:    bill.paid_amount,
          notes:          bill.notes,
        },
        items:    items.map((it: any) => ({ description: it.description, quantity: it.quantity, unit_price: it.unit_price })),
        patient:  { full_name: patient.full_name, email: patient.email, phone: patient.phone, address: patient.address },
        payments: payments.map((p: any) => ({ amount: p.amount, payment_method: p.payment_method, paid_at: p.paid_at, reference_number: p.reference_number })),
      })
    )

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="invoice-${bill.invoice_number}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    })
  } catch (err) {
    console.error('[GET /api/billing/[id]/pdf]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
