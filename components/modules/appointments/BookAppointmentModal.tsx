'use client'

import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, addMinutes } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, Search } from 'lucide-react'

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import SlotPicker from '@/components/shared/SlotPicker'
import { supabase } from '@/lib/supabase/client'
import { getDoctorAvailableSlots } from '@/lib/utils'
import type { TimeSlot, DoctorWithProfile } from '@/types'

const schema = z.object({
  patient_id: z.string().min(1, 'Patient required'),
  doctor_id: z.string().min(1, 'Doctor required'),
  date: z.string().min(1, 'Date required'),
  type: z.enum(['scheduled', 'walk_in', 'emergency', 'follow_up']),
  priority: z.enum(['normal', 'urgent', 'critical']),
  reason: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface BookAppointmentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-fill patient if opened from a patient profile */
  defaultPatientId?: string
  onSuccess?: () => void
}

export default function BookAppointmentModal({ open, onOpenChange, defaultPatientId, onSuccess }: BookAppointmentModalProps) {
  const [loading, setLoading] = useState(false)
  const [doctors, setDoctors] = useState<DoctorWithProfile[]>([])
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [patientSearch, setPatientSearch] = useState('')
  const [patients, setPatients] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)
  const [slotDuration, setSlotDuration] = useState(15)

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'scheduled', priority: 'normal', patient_id: defaultPatientId ?? '' },
  })

  const watchedDoctorId = watch('doctor_id')
  const watchedDate = watch('date')

  // Load doctors
  useEffect(() => {
    if (!open) return
    supabase.from('doctors').select('*, profile:profiles(*)').eq('is_active', true)
      .then(({ data }) => setDoctors((data as DoctorWithProfile[]) ?? []))
  }, [open])

  // Load slots when doctor + date changes
  useEffect(() => {
    if (!watchedDoctorId || !watchedDate) { setSlots([]); return }
    setSlotsLoading(true)
    setSelectedSlot(null)
    // Also fetch slot duration for this doctor/day
    const dow = new Date(watchedDate).getDay()
    supabase.from('doctor_schedules').select('slot_duration_minutes').eq('doctor_id', watchedDoctorId).eq('day_of_week', dow).single()
      .then(({ data }) => { if (data) setSlotDuration(data.slot_duration_minutes) })
    getDoctorAvailableSlots(watchedDoctorId, watchedDate)
      .then(setSlots).finally(() => setSlotsLoading(false))
  }, [watchedDoctorId, watchedDate])

  // Patient live search
  useEffect(() => {
    if (!patientSearch.trim()) { setPatients([]); return }
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('patients')
        .select('id, profiles(full_name, phone)')
        .ilike('profiles.full_name', `%${patientSearch}%`)
        .limit(6)
      setPatients(data ?? [])
    }, 300)
    return () => clearTimeout(timer)
  }, [patientSearch])

  const onSubmit = async (data: FormValues) => {
    if (!selectedSlot) { toast.error('Please select a time slot'); return }
    setLoading(true)
    try {
      const [slotH, slotM] = selectedSlot.split(':').map(Number)
      const scheduledAt = new Date(data.date)
      scheduledAt.setHours(slotH, slotM, 0, 0)
      const endAt = addMinutes(scheduledAt, slotDuration)

      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: data.patient_id,
          doctor_id: data.doctor_id,
          scheduled_at: scheduledAt.toISOString(),
          end_at: endAt.toISOString(),
          type: data.type,
          priority: data.priority,
          reason: data.reason,
          notes: data.notes,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed to book appointment')

      toast.success('Appointment booked successfully')
      reset(); setSelectedSlot(null); setSelectedPatient(null); setPatientSearch('')
      onOpenChange(false); onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Booking failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-1">
          {/* Patient search */}
          {!defaultPatientId && (
            <div className="space-y-1.5">
              <Label>Patient</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name…"
                  value={selectedPatient ? selectedPatient.profiles?.full_name : patientSearch}
                  onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
                  className="pl-9"
                />
              </div>
              {patients.length > 0 && !selectedPatient && (
                <div className="border border-border rounded-lg overflow-hidden">
                  {patients.map((p: any) => (
                    <button key={p.id} type="button"
                      onClick={() => { setSelectedPatient(p); setValue('patient_id', p.id); setPatients([]) }}
                      className="w-full text-left px-3 py-2.5 text-sm hover:bg-muted/40 transition-colors border-b border-border last:border-0">
                      <span className="font-medium">{p.profiles?.full_name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">{p.profiles?.phone}</span>
                    </button>
                  ))}
                </div>
              )}
              {errors.patient_id && <p className="text-xs text-destructive">{errors.patient_id.message}</p>}
            </div>
          )}

          {/* Doctor + Type + Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Doctor</Label>
              <Controller name="doctor_id" control={control} render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                  <SelectContent>
                    {doctors.map((d) => (
                      <SelectItem key={d.id} value={d.id}>Dr. {d.profile?.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )} />
              {errors.doctor_id && <p className="text-xs text-destructive">{errors.doctor_id.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Controller name="type" control={control} render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="follow_up">Follow-up</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="walk_in">Walk-in</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller name="priority" control={control} render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="appt_date">Date</Label>
            <Input id="appt_date" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('date')} />
            {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
          </div>

          {/* Slot Picker */}
          {watchedDoctorId && watchedDate && (
            <div className="space-y-2">
              <Label>Available Slots</Label>
              <SlotPicker slots={slots} selected={selectedSlot} onSelect={setSelectedSlot} isLoading={slotsLoading} />
            </div>
          )}

          {/* Reason + Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reason">Reason</Label>
              <Input id="reason" placeholder="Chief complaint…" {...register('reason')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input id="notes" {...register('notes')} />
            </div>
          </div>

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading || !selectedSlot}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Book Appointment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
