import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import PrescriptionPDF from '@/components/modules/prescriptions/PrescriptionPDF'

/**
 * GET /api/prescriptions/[id]/pdf
 * Task 7.7 — fetch full prescription data, render PDF, stream as application/pdf.
 */

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Fetch prescription with joined data
    const { data: prescription, error: rxErr } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('id', id)
      .single()

    if (rxErr || !prescription) return NextResponse.json({ error: 'Prescription not found' }, { status: 404 })

    // Items
    const { data: items, error: itemsErr } = await supabase
      .from('prescription_items')
      .select('*')
      .eq('prescription_id', id)
    if (itemsErr) return NextResponse.json({ error: itemsErr.message }, { status: 500 })

    // Doctor
    const { data: doctor } = await supabase
      .from('doctors')
      .select('*, profile:profiles(*)')
      .eq('id', prescription.doctor_id)
      .single()

    // Patient
    const { data: patient } = await supabase
      .from('patients')
      .select('*, profile:profiles(*)')
      .eq('id', prescription.patient_id)
      .single()

    if (!doctor || !patient) return NextResponse.json({ error: 'Missing linked data' }, { status: 500 })

    // Render PDF to buffer
    const pdfBuffer = await renderToBuffer(
      React.createElement(PrescriptionPDF, {
        prescription,
        items: items ?? [],
        doctor: doctor as any,
        patient: patient as any,
      })
    )

    const patientName = (patient as any).profile?.full_name?.replace(/\s+/g, '_') ?? 'prescription'
    const filename = `Prescription_${patientName}_${id.slice(0, 6)}.pdf`

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-cache',
      },
    })
  } catch (err) {
    console.error('[GET /api/prescriptions/:id/pdf]', err)
    return NextResponse.json({ error: 'PDF generation failed' }, { status: 500 })
  }
}
