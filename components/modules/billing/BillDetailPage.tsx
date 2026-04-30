'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { format, isPast } from 'date-fns'
import { Download, ArrowLeft, CreditCard } from 'lucide-react'

import { Button } from '@/components/ui/button'
import RecordPaymentModal from '@/components/modules/billing/RecordPaymentModal'
import StarRating from '@/components/modules/feedback/StarRating'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  partial:   'bg-blue-400/10 text-blue-400 border-blue-400/20',
  paid:      'bg-green-400/10 text-green-400 border-green-400/20',
  overdue:   'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

interface BillDetailPageProps {
  backPath: string  // e.g. '/admin/billing'
  canRecord?: boolean
}

export default function BillDetailPage({ backPath, canRecord = true }: BillDetailPageProps) {
  const { id }   = useParams<{ id: string }>()
  const router   = useRouter()
  const [bill, setBill]             = useState<any | null>(null)
  const [items, setItems]           = useState<any[]>([])
  const [payments, setPayments]     = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [paymentOpen, setPaymentOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [billRes, itemsRes, paymentsRes] = await Promise.all([
      supabase.from('bills').select('*, patient:patients(*, profile:profiles(full_name, email, phone, address))').eq('id', id).single(),
      supabase.from('bill_items').select('*').eq('bill_id', id),
      supabase.from('payments').select('*').eq('bill_id', id).order('paid_at'),
    ])
    setBill(billRes.data)
    setItems(itemsRes.data ?? [])
    setPayments(paymentsRes.data ?? [])
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  if (loading) return <div className="py-20 text-center text-muted-foreground text-sm animate-pulse">Loading invoice…</div>
  if (!bill)   return <div className="py-20 text-center text-destructive">Bill not found</div>

  const patient   = bill.patient?.profile ?? {}
  const balance   = bill.total_amount - bill.paid_amount
  const isOverdue = bill.status !== 'paid' && bill.due_date && isPast(new Date(bill.due_date))

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Topbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <button onClick={() => router.push(backPath)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />Back to Billing
        </button>
        <div className="flex items-center gap-2">
          {canRecord && bill.status !== 'paid' && bill.status !== 'cancelled' && (
            <Button variant="outline" className="gap-2" onClick={() => setPaymentOpen(true)}>
              <CreditCard className="h-4 w-4" />Record Payment
            </Button>
          )}
          <Button className="gap-2" onClick={() => window.open(`/api/billing/${id}/pdf`, '_blank')}>
            <Download className="h-4 w-4" />Download Invoice
          </Button>
        </div>
      </div>

      {/* Invoice header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">Invoice #{bill.invoice_number}</h1>
            <p className="text-sm text-muted-foreground mt-1">Created {format(new Date(bill.created_at), 'dd MMMM yyyy')}</p>
          </div>
          <span className={cn('inline-flex items-center rounded-full px-3 py-1 text-xs font-bold border uppercase', STATUS_STYLE[bill.status])}>
            {bill.status}
          </span>
        </div>

        {/* Patient info */}
        <div className="grid grid-cols-2 gap-6 border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Patient</p>
            <p className="font-semibold">{patient.full_name}</p>
            {patient.phone && <p className="text-sm text-muted-foreground">{patient.phone}</p>}
            {patient.email && <p className="text-sm text-muted-foreground">{patient.email}</p>}
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Due Date</p>
            <p className={cn('font-semibold', isOverdue ? 'text-destructive' : '')}>
              {format(new Date(bill.due_date), 'dd MMMM yyyy')}
              {isOverdue && <span className="ml-2 text-xs">Overdue</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Items table */}
      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Description</th>
              <th className="text-center px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Qty</th>
              <th className="text-right px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Unit Price</th>
              <th className="text-right px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item: any) => (
              <tr key={item.id} className="hover:bg-muted/20">
                <td className="px-4 py-3">{item.description}</td>
                <td className="px-4 py-3 text-center">{item.quantity}</td>
                <td className="px-4 py-3 text-right">₹{Number(item.unit_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td className="px-4 py-3 text-right font-medium">₹{(item.quantity * item.unit_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-muted/20 border-t border-border">
            <tr>
              <td colSpan={3} className="px-4 py-3 text-right font-semibold">Subtotal</td>
              <td className="px-4 py-3 text-right font-bold">₹{Number(bill.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
            {bill.paid_amount > 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-2 text-right text-sm text-muted-foreground">Amount Paid</td>
                <td className="px-4 py-2 text-right text-sm text-green-500">− ₹{Number(bill.paid_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            )}
            <tr>
              <td colSpan={3} className="px-4 py-3 text-right font-bold">Balance Due</td>
              <td className={cn('px-4 py-3 text-right text-lg font-bold', balance > 0 ? 'text-destructive' : 'text-green-500')}>
                ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Payment history */}
      {payments.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Payment History</h3>
          <div className="rounded-xl border border-border divide-y divide-border">
            {payments.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium capitalize">{p.payment_method.replace('_', ' ')}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(p.paid_at), 'dd MMM yyyy, h:mm a')}{p.reference_number && ` · Ref: ${p.reference_number}`}</p>
                </div>
                <span className="font-bold text-green-500">₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {bill.notes && (
        <div className="rounded-xl border border-border p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Notes</p>
          <p className="text-sm">{bill.notes}</p>
        </div>
      )}

      <RecordPaymentModal
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        billId={id}
        remainingBalance={balance}
        onSuccess={load}
      />
    </div>
  )
}
