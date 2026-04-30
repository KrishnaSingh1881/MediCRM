'use client'

import React, { useState, useEffect } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, Plus, Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import EmergencyBanner from '@/components/shared/EmergencyBanner'
import MedicineRow from '@/components/modules/prescriptions/MedicineRow'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import type { Appointment, EmergencyProfile } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Schema
// ─────────────────────────────────────────────────────────────────────────────

const medicineSchema = z.object({
  medicine_name: z.string().min(1, 'Required'),
  dosage: z.string().min(1, 'Required'),
  frequency: z.string().min(1, 'Required'),
  duration: z.string().optional().default(''),
  instructions: z.string().optional().default(''),
})

const schema = z.object({
  patient_id: z.string().min(1, 'Patient required'),
  appointment_id: z.string().optional(),
  diagnosis: z.string().min(2, 'Diagnosis required'),
  valid_until: z.string().optional(),
  notes: z.string().optional(),
  medicines: z.array(medicineSchema).min(1, 'At least one medicine required'),
})

type FormValues = z.infer<typeof schema>

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface PrescriptionFormProps {
  /** Pre-filled from patient profile page; disables the patient search */
  defaultPatientId?: string
  defaultPatientName?: string
  onSuccess?: (prescriptionId: string) => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function PrescriptionForm({ defaultPatientId, defaultPatientName, onSuccess }: PrescriptionFormProps) {
  const { profile } = useUser()
  const [loading, setLoading] = useState(false)
  const [patientSearch, setPatientSearch] = useState('')
  const [patientResults, setPatientResults] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)
  const [emergencyProfile, setEmergencyProfile] = useState<EmergencyProfile | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [doctorId, setDoctorId] = useState<string>('')

  const {
    register, handleSubmit, control, setValue, reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      patient_id: defaultPatientId ?? '',
      medicines: [{ medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'medicines' })

  // Resolve doctor ID for current user
  useEffect(() => {
    if (!profile?.id) return
    supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setDoctorId(data.id) })
  }, [profile?.id])

  // Pre-load patient if defaultPatientId
  useEffect(() => {
    if (!defaultPatientId) return
    supabase.from('patients').select('id, profiles(full_name, phone)')
      .eq('id', defaultPatientId).single()
      .then(({ data }) => { if (data) setSelectedPatient(data) })
    fetchEmergencyProfile(defaultPatientId)
    fetchAppointments(defaultPatientId)
  }, [defaultPatientId])

  // Patient live search
  useEffect(() => {
    if (defaultPatientId || !patientSearch.trim()) { setPatientResults([]); return }
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('patients')
        .select('id, profiles(full_name, phone)')
        .ilike('profiles.full_name', `%${patientSearch}%`)
        .limit(6)
      setPatientResults(data ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [patientSearch, defaultPatientId])

  async function fetchEmergencyProfile(patientId: string) {
    const { data } = await supabase
      .from('emergency_profiles')
      .select('*')
      .eq('patient_id', patientId)
      .single()
    setEmergencyProfile(data as EmergencyProfile | null)
  }

  async function fetchAppointments(patientId: string) {
    const { data } = await supabase
      .from('appointments')
      .select('id, scheduled_at, type')
      .eq('patient_id', patientId)
      .in('status', ['confirmed', 'completed'])
      .order('scheduled_at', { ascending: false })
      .limit(10)
    setAppointments((data as Appointment[]) ?? [])
  }

  function selectPatient(p: any) {
    setSelectedPatient(p)
    setValue('patient_id', p.id)
    setPatientResults([])
    setPatientSearch('')
    fetchEmergencyProfile(p.id)
    fetchAppointments(p.id)
  }

  const onSubmit = async (data: FormValues) => {
    if (!doctorId) { toast.error('Doctor profile not found'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: data.patient_id,
          doctor_id: doctorId,
          appointment_id: data.appointment_id || null,
          diagnosis: data.diagnosis,
          valid_until: data.valid_until || null,
          notes: data.notes || null,
          medicines: data.medicines,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed to create prescription')
      toast.success('Prescription created successfully')
      reset()
      setSelectedPatient(null)
      setEmergencyProfile(null)
      onSuccess?.(result.prescription.id)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Patient */}
      {!defaultPatientId && (
        <div className="space-y-1.5">
          <Label>Patient</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patient by name…"
              value={selectedPatient ? selectedPatient.profiles?.full_name : patientSearch}
              onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
              className="pl-9"
            />
          </div>
          {patientResults.length > 0 && !selectedPatient && (
            <div className="border border-border rounded-lg overflow-hidden">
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

      {/* Emergency Banner — shown when patient has allergies */}
      {emergencyProfile && (
        <EmergencyBanner
          allergies={emergencyProfile.allergies}
          bloodGroup={emergencyProfile.blood_group}
          critical_conditions={emergencyProfile.critical_conditions}
        />
      )}

      {/* Appointment (optional link) */}
      {appointments.length > 0 && (
        <div className="space-y-1.5">
          <Label>Link to Appointment <span className="text-muted-foreground text-xs">(optional)</span></Label>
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

      {/* Diagnosis */}
      <div className="space-y-1.5">
        <Label htmlFor="diagnosis">Diagnosis</Label>
        <Input id="diagnosis" placeholder="e.g. Acute Bacterial Pharyngitis" {...register('diagnosis')} />
        {errors.diagnosis && <p className="text-xs text-destructive">{errors.diagnosis.message}</p>}
      </div>

      {/* Medicines */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Medicines</Label>
          <Button type="button" variant="outline" size="sm" className="gap-1.5"
            onClick={() => append({ medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' })}>
            <Plus className="h-3.5 w-3.5" />Add Medicine
          </Button>
        </div>
        {errors.medicines?.message && (
          <p className="text-xs text-destructive">{errors.medicines.message}</p>
        )}
        <div className="space-y-3">
          {fields.map((field, index) => (
            <MedicineRow
              key={field.id}
              index={index}
              register={register}
              errors={errors}
              onRemove={remove}
              isRemovable={fields.length > 1}
            />
          ))}
        </div>
      </div>

      {/* Valid Until + Notes */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="valid_until">Valid Until <span className="text-muted-foreground text-xs">(optional)</span></Label>
          <Input id="valid_until" type="date" min={format(new Date(), 'yyyy-MM-dd')} {...register('valid_until')} />
        </div>
        <div className="space-y-1.5 col-span-2">
          <Label htmlFor="rx_notes">Additional Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
          <Textarea id="rx_notes" rows={3} placeholder="Special instructions, diet advice…" {...register('notes')} />
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
        Create Prescription
      </Button>
    </form>
  )
}
