'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Plus, Loader2, Search } from 'lucide-react'
import { nanoid } from 'nanoid'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import BillItemRow, { type BillItem } from '@/components/modules/billing/BillItemRow'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import type { Appointment } from '@/types'

const schema = z.object({
  patient_id:     z.string().min(1, 'Patient required'),
  appointment_id: z.string().optional(),
  due_date:       z.string().min(1, 'Due date required'),
  notes:          z.string().optional(),
})
type FormValues = z.infer<typeof schema>

interface CreateBillModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPatientId?: string
  onSuccess?: () => void
}

export default function CreateBillModal({ open, onOpenChange, defaultPatientId, onSuccess }: CreateBillModalProps) {
  const { profile } = useUser()
  const [loading, setLoading]               = useState(false)
  const [items, setItems]                   = useState<BillItem[]>([
    { id: nanoid(), description: '', quantity: 1, unit_price: 0 },
  ])
  const [patientSearch, setPatientSearch]   = useState('')
  const [patientResults, setPatientResults] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)
  const [appointments, setAppointments]     = useState<Appointment[]>([])

  const { register, handleSubmit, control, setValue, reset, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { patient_id: defaultPatientId ?? '' },
  })

  const watchedPatient = watch('patient_id')

  useEffect(() => {
    if (!open) { reset(); setItems([{ id: nanoid(), description: '', quantity: 1, unit_price: 0 }]); setSelectedPatient(null); setPatientSearch('') }
  }, [open])

  useEffect(() => {
    if (defaultPatientId) {
      setValue('patient_id', defaultPatientId)
      supabase.from('patients').select('id, profiles(full_name)').eq('id', defaultPatientId).single()
        .then(({ data }) => { if (data) setSelectedPatient(data) })
      fetchAppts(defaultPatientId)
    }
  }, [defaultPatientId])

  useEffect(() => {
    if (defaultPatientId || !patientSearch.trim()) { setPatientResults([]); return }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('patients').select('id, profiles(full_name, phone)')
        .ilike('profiles.full_name', `%${patientSearch}%`).limit(6)
      setPatientResults(data ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [patientSearch, defaultPatientId])

  useEffect(() => {
    if (watchedPatient && watchedPatient !== defaultPatientId) fetchAppts(watchedPatient)
  }, [watchedPatient])

  async function fetchAppts(pid: string) {
    const { data } = await supabase.from('appointments').select('id, scheduled_at, type')
      .eq('patient_id', pid).in('status', ['confirmed', 'completed']).order('scheduled_at', { ascending: false }).limit(10)
    setAppointments((data as Appointment[]) ?? [])
  }

  function selectPatient(p: any) {
    setSelectedPatient(p); setValue('patient_id', p.id); setPatientResults([]); setPatientSearch(''); fetchAppts(p.id)
  }

  // Items management
  const updateItem = (id: string, field: keyof BillItem, value: string | number) => {
    setItems((prev) => prev.map((it) => it.id === id ? { ...it, [field]: value } : it))
  }
  const addItem    = () => setItems((prev) => [...prev, { id: nanoid(), description: '', quantity: 1, unit_price: 0 }])
  const deleteItem = (id: string) => setItems((prev) => prev.filter((it) => it.id !== id))

  const grandTotal = items.reduce((s, it) => s + it.quantity * it.unit_price, 0)

  const onSubmit = async (data: FormValues) => {
    if (items.some((it) => !it.description.trim())) { toast.error('All items need a description'); return }
    if (grandTotal === 0) { toast.error('Total amount cannot be zero'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id:     data.patient_id,
          appointment_id: data.appointment_id || null,
          due_date:       data.due_date,
          notes:          data.notes || null,
          items: items.map(({ id: _, ...it }) => it),
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed to create bill')
      toast.success('Bill created successfully')
      onOpenChange(false); onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Bill</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-1">
          {/* Patient */}
          {!defaultPatientId && (
            <div className="space-y-1.5">
              <Label>Patient <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search patient…"
                  value={selectedPatient ? selectedPatient.profiles?.full_name : patientSearch}
                  onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
                  className="pl-9" />
              </div>
              {patientResults.length > 0 && !selectedPatient && (
                <div className="border rounded-lg overflow-hidden shadow-sm">
                  {patientResults.map((p: any) => (
                    <button key={p.id} type="button" onClick={() => selectPatient(p)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-muted/40 border-b last:border-0">
                      {p.profiles?.full_name}
                    </button>
                  ))}
                </div>
              )}
              {errors.patient_id && <p className="text-xs text-destructive">{errors.patient_id.message}</p>}
            </div>
          )}

          {/* Optional appointment link */}
          {appointments.length > 0 && (
            <div className="space-y-1.5">
              <Label>Link Appointment <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Controller name="appointment_id" control={control} render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger><SelectValue placeholder="Select appointment…" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {appointments.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {format(new Date(a.scheduled_at), 'dd MMM yyyy, h:mm a')} — {a.type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )} />
            </div>
          )}

          {/* Bill items */}
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_80px_100px_100px_36px] gap-2 px-0.5">
              <p className="text-xs font-medium text-muted-foreground">Description</p>
              <p className="text-xs font-medium text-muted-foreground text-center">Qty</p>
              <p className="text-xs font-medium text-muted-foreground">Unit Price</p>
              <p className="text-xs font-medium text-muted-foreground text-right">Total</p>
              <div />
            </div>
            {items.map((item, i) => (
              <BillItemRow key={item.id} item={item} index={i} onChange={updateItem} onDelete={deleteItem} />
            ))}
            <button type="button" onClick={addItem}
              className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 mt-1">
              <Plus className="h-3.5 w-3.5" />Add Item
            </button>
          </div>

          {/* Grand total */}
          <div className="flex justify-end items-center gap-4 border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Grand Total</span>
            <span className="text-xl font-bold">
              ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* Due date */}
          <div className="space-y-1.5">
            <Label htmlFor="bill_due_date">Due Date <span className="text-destructive">*</span></Label>
            <Input id="bill_due_date" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('due_date')} />
            {errors.due_date && <p className="text-xs text-destructive">{errors.due_date.message}</p>}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="bill_notes">Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea id="bill_notes" rows={2} {...register('notes')} />
          </div>

          <DialogFooter className="pt-1" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Create Bill
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
