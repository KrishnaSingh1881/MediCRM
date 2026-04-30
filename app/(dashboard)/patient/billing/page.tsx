'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  partial:   'bg-blue-400/10 text-blue-400 border-blue-400/20',
  paid:      'bg-green-400/10 text-green-400 border-green-400/20',
  overdue:   'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

export default function PatientBillingPage() {
  const { profile } = useUser()
  const [bills, setBills]   = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!profile?.id) return
    setLoading(true)
    // Get patient ID from profile
    const { data: patient } = await supabase.from('patients').select('id').eq('profile_id', profile.id).single()
    if (!patient) { setLoading(false); return }

    const { data } = await supabase
      .from('bills')
      .select('*')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false })
    setBills(data ?? [])
    setLoading(false)
  }, [profile?.id])

  useEffect(() => { load() }, [load])

  if (loading) return <div className="py-20 text-center text-muted-foreground text-sm animate-pulse">Loading bills…</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Bills</h1>
        <p className="text-sm text-muted-foreground mt-1">{bills.length} invoice{bills.length !== 1 ? 's' : ''}</p>
      </div>

      {bills.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground text-sm">No bills found.</div>
      ) : (
        <div className="space-y-3">
          {bills.map((bill: any) => (
            <div key={bill.id} className="rounded-xl border border-border bg-card p-5 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm font-semibold">{bill.invoice_number}</p>
                  <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border uppercase', STATUS_STYLE[bill.status])}>
                    {bill.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Issued {format(new Date(bill.created_at), 'dd MMM yyyy')}
                  {bill.due_date && ` · Due ${format(new Date(bill.due_date), 'dd MMM yyyy')}`}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <p className="font-bold">₹{Number(bill.total_amount).toLocaleString('en-IN')}</p>
                  {bill.paid_amount > 0 && bill.status !== 'paid' && (
                    <p className="text-xs text-green-500">₹{Number(bill.paid_amount).toLocaleString('en-IN')} paid</p>
                  )}
                </div>
                <Button size="sm" variant="outline" className="gap-1.5 shrink-0"
                  onClick={() => window.open(`/api/billing/${bill.id}/pdf`, '_blank')}>
                  <Download className="h-3.5 w-3.5" />Invoice
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
