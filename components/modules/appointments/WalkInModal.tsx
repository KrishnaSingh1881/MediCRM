'use client'

import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { addMinutes, format } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, Search } from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import type { DoctorWithProfile } from '@/types'

const schema = z.object({
  patient_id: z.string().min(1, 'Patient required'),
  doctor_id: z.string().min(1, 'Doctor required'),
  reason: z.string().min(1, 'Reason required'),
})
type FormValues = z.infer<typeof schema>

interface WalkInModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export default function WalkInModal({ open, onOpenChange, onSuccess }: WalkInModalProps) {
  const [loading, setLoading] = useState(false)
  const [doctors, setDoctors] = useState<DoctorWithProfile[]>([])
  const [patients, setPatients] = useState<any[]>([])
  const [patientSearch, setPatientSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)

  const { register, handleSubmit, control, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    if (!open) return
    supabase.from('doctors').select('*, profile:profiles(*)').eq('is_active', true)
      .then(({ data }) => setDoctors((data as DoctorWithProfile[]) ?? []))
  }, [open])

  useEffect(() => {
    if (!patientSearch.trim()) { setPatients([]); return }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('patients').select('id, profiles(full_name, phone)').ilike('profiles.full_name', `%${patientSearch}%`).limit(6)
      setPatients(data ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [patientSearch])

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const now = new Date()
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: data.patient_id,
          doctor_id: data.doctor_id,
          scheduled_at: now.toISOString(),
          end_at: addMinutes(now, 15).toISOString(),
          type: 'walk_in',
          priority: 'normal',
          reason: data.reason,
          // walk-in goes straight to confirmed
          status: 'confirmed',
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed')
      toast.success('Walk-in appointment created')
      reset(); setSelectedPatient(null); setPatientSearch('')
      onOpenChange(false); onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Walk-in Appointment</DialogTitle>
          <p className="text-sm text-muted-foreground">Creates an immediately confirmed appointment for now.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label>Patient</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patient…"
                value={selectedPatient ? selectedPatient.profiles?.full_name : patientSearch}
                onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
                className="pl-9"
              />
            </div>
            {patients.length > 0 && !selectedPatient && (
              <div className="border rounded-lg overflow-hidden">
                {patients.map((p: any) => (
                  <button key={p.id} type="button"
                    onClick={() => { setSelectedPatient(p); setValue('patient_id', p.id); setPatients([]) }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-muted/40 border-b last:border-0">
                    <span className="font-medium">{p.profiles?.full_name}</span>
                    <span className="text-muted-foreground ml-2 text-xs">{p.profiles?.phone}</span>
                  </button>
                ))}
              </div>
            )}
            {errors.patient_id && <p className="text-xs text-destructive">{errors.patient_id.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Doctor (Available Now)</Label>
            <Controller name="doctor_id" control={control} render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>Dr. {d.profile?.full_name} — {d.specialization}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
            {errors.doctor_id && <p className="text-xs text-destructive">{errors.doctor_id.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wi_reason">Reason</Label>
            <Input id="wi_reason" placeholder="Chief complaint…" {...register('reason')} />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
          </div>

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Confirm Walk-in
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
