'use client'

import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { Download, ArrowLeft, Pill } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const STATUS_STYLE: Record<string, string> = {
  active:    'bg-primary/10 text-primary border-primary/20',
  expired:   'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
}

export default function PrescriptionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params)
  const [prescription, setPrescription] = useState<any | null>(null)
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [rxRes, itemRes] = await Promise.all([
        supabase.from('prescriptions').select('*, patients(profiles(full_name, phone, email))').eq('id', id).single(),
        supabase.from('prescription_items').select('*').eq('prescription_id', id),
      ])
      setPrescription(rxRes.data)
      setItems(itemRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return <div className="py-20 text-center text-muted-foreground animate-pulse">Loading…</div>
  if (!prescription) return <div className="py-20 text-center text-muted-foreground">Prescription not found.</div>

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <Link href="/dashboard/doctor/prescriptions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Back to Prescriptions
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Prescription Detail</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Patient: <strong>{prescription.patients?.profiles?.full_name}</strong> ·{' '}
            {format(new Date(prescription.created_at), 'dd MMM yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border capitalize', STATUS_STYLE[prescription.status])}>
            {prescription.status}
          </span>
          <Button asChild size="sm" variant="outline">
            <a href={`/api/prescriptions/${id}/pdf`} target="_blank" rel="noopener noreferrer" className="gap-1.5">
              <Download className="h-4 w-4" />Download PDF
            </a>
          </Button>
        </div>
      </div>

      {/* Diagnosis */}
      <Card className="p-5">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Diagnosis</p>
        <p className="text-lg font-semibold">{prescription.diagnosis}</p>
        {prescription.valid_until && (
          <p className="text-xs text-muted-foreground mt-1">
            Valid until: {format(new Date(prescription.valid_until), 'dd MMM yyyy')}
          </p>
        )}
      </Card>

      {/* Medicines */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Pill className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Medicines ({items.length})</h2>
        </div>
        <div className="space-y-2">
          {items.map((item, i) => (
            <Card key={item.id} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{item.medicine_name}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {item.dosage} · {item.frequency}{item.duration ? ` · ${item.duration}` : ''}
                  </p>
                  {item.instructions && (
                    <p className="text-xs text-muted-foreground mt-1 italic">{item.instructions}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">#{i + 1}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Notes */}
      {prescription.notes && (
        <Card className="p-5 border-l-4 border-l-primary/40">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Additional Notes</p>
          <p className="text-sm leading-relaxed">{prescription.notes}</p>
        </Card>
      )}
    </div>
  )
}
