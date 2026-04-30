'use client'

import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, Search } from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import type { Appointment, DoctorWithProfile } from '@/types'

const schema = z.object({
  patient_id:     z.string().min(1, 'Patient required'),
  doctor_id:      z.string().min(1, 'Doctor required'),
  appointment_id: z.string().optional(),
  scheduled_date: z.string().min(1, 'Date required'),
  reason:         z.string().min(2, 'Reason required'),
})
type FormValues = z.infer<typeof schema>

interface CreateFollowUpModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPatientId?: string
  onSuccess?: () => void
}

export default function CreateFollowUpModal({ open, onOpenChange, defaultPatientId, onSuccess }: CreateFollowUpModalProps) {
  const { profile } = useUser()
  const [loading, setLoading]             = useState(false)
  const [doctors, setDoctors]             = useState<DoctorWithProfile[]>([])
  const [patientSearch, setPatientSearch] = useState('')
  const [patientResults, setPatientResults] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)
  const [appointments, setAppointments]   = useState<Appointment[]>([])

  const { register, handleSubmit, control, setValue, reset, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { patient_id: defaultPatientId ?? '' },
  })

  const watchedPatient = watch('patient_id')

  useEffect(() => {
    if (!open) return
    supabase.from('doctors').select('*, profile:profiles(*)').eq('is_active', true)
      .then(({ data }) => setDoctors((data as DoctorWithProfile[]) ?? []))

    // Pre-fill if doctor role
    if (profile?.role === 'doctor') {
      supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
        .then(({ data }) => { if (data) setValue('doctor_id', data.id) })
    }
  }, [open, profile])

  useEffect(() => {
    if (!defaultPatientId) return
    supabase.from('patients').select('id, profiles(full_name)').eq('id', defaultPatientId).single()
      .then(({ data }) => { if (data) setSelectedPatient(data) })
    fetchAppts(defaultPatientId)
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

  async function fetchAppts(patientId: string) {
    const { data } = await supabase.from('appointments').select('id, scheduled_at, type')
      .eq('patient_id', patientId).in('status', ['confirmed', 'completed'])
      .order('scheduled_at', { ascending: false }).limit(10)
    setAppointments((data as Appointment[]) ?? [])
  }

  function selectPatient(p: any) {
    setSelectedPatient(p)
    setValue('patient_id', p.id)
    setPatientResults([])
    setPatientSearch('')
    fetchAppts(p.id)
  }

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const { data: fu, error } = await supabase.from('follow_ups').insert({
        patient_id:     data.patient_id,
        doctor_id:      data.doctor_id,
        appointment_id: data.appointment_id || null,
        scheduled_date: data.scheduled_date,
        reason:         data.reason,
        status:         'pending',
        reminder_sent:  false,
        created_by:     profile!.id,
      }).select().single()

      if (error) throw error

      await supabase.from('interactions').insert({
        patient_id:   data.patient_id,
        type:         'reminder',
        title:        'Follow-up Scheduled',
        description:  `${data.reason} on ${format(new Date(data.scheduled_date), 'dd MMM yyyy')}`,
        triggered_by: profile!.id,
      })

      toast.success('Follow-up created')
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Follow-up</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          {/* Patient */}
          {!defaultPatientId && (
            <div className="space-y-1.5">
              <Label>Patient</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search patient…"
                  value={selectedPatient ? selectedPatient.profiles?.full_name : patientSearch}
                  onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
                  className="pl-9" />
              </div>
              {patientResults.length > 0 && !selectedPatient && (
                <div className="border rounded-lg overflow-hidden">
                  {patientResults.map((p: any) => (
                    <button key={p.id} type="button" onClick={() => selectPatient(p)}
                      className="w-full text-left px-3 py-2.5 text-sm hover:bg-muted/40 border-b last:border-0">
                      <span className="font-medium">{p.profiles?.full_name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">{p.profiles?.phone}</span>
                    </button>
                  ))}
                </div>
              )}
              {errors.patient_id && <p className="text-xs text-destructive">{errors.patient_id.message}</p>}
            </div>
          )}

          {/* Doctor */}
          <div className="space-y-1.5">
            <Label>Assigned Doctor</Label>
            <Controller name="doctor_id" control={control} render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      Dr. {d.profile?.full_name} — {d.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
            {errors.doctor_id && <p className="text-xs text-destructive">{errors.doctor_id.message}</p>}
          </div>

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
                        {format(new Date(a.scheduled_at), 'dd MMM yyyy, h:mm a')} — {a.type.replace('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )} />
            </div>
          )}

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="fu_date">Scheduled Date</Label>
            <Input id="fu_date" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('scheduled_date')} />
            {errors.scheduled_date && <p className="text-xs text-destructive">{errors.scheduled_date.message}</p>}
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="fu_reason">Reason</Label>
            <Textarea id="fu_reason" rows={3} placeholder="e.g. Post-surgery check-up, medication review…" {...register('reason')} />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
          </div>

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Create Follow-up
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
