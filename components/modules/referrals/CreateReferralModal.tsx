'use client'

import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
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
import type { DoctorWithProfile } from '@/types'

const schema = z.object({
  patient_id:            z.string().min(1, 'Patient required'),
  referred_to_doctor_id: z.string().min(1, 'Referred-to doctor required'),
  reason:                z.string().min(2, 'Reason required'),
  notes:                 z.string().optional(),
}).refine(
  (d) => d.referred_to_doctor_id !== '__self__',
  { message: 'Cannot refer to yourself', path: ['referred_to_doctor_id'] }
)

type FormValues = z.infer<typeof schema>

interface CreateReferralModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPatientId?: string
  /** Doctor ID of the referring doctor — used for self-referral guard */
  referringDoctorId?: string
  onSuccess?: () => void
}

export default function CreateReferralModal({ open, onOpenChange, defaultPatientId, referringDoctorId, onSuccess }: CreateReferralModalProps) {
  const { profile } = useUser()
  const [loading, setLoading]               = useState(false)
  const [doctors, setDoctors]               = useState<DoctorWithProfile[]>([])
  const [selfDoctorId, setSelfDoctorId]     = useState(referringDoctorId ?? '')
  const [patientSearch, setPatientSearch]   = useState('')
  const [patientResults, setPatientResults] = useState<any[]>([])
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null)

  const { register, handleSubmit, control, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { patient_id: defaultPatientId ?? '' },
  })

  // Sync prop → state whenever parent resolves doctorId after modal has already mounted
  useEffect(() => {
    if (referringDoctorId) setSelfDoctorId(referringDoctorId)
  }, [referringDoctorId])

  useEffect(() => {
    if (!open) return
    supabase.from('doctors').select('*, profile:profiles(*)').eq('is_active', true)
      .then(({ data }) => setDoctors((data as DoctorWithProfile[]) ?? []))

    if (!referringDoctorId && profile?.id) {
      supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
        .then(({ data }) => { if (data) setSelfDoctorId(data.id) })
    }

    if (defaultPatientId) {
      supabase.from('patients').select('id, profiles(full_name)').eq('id', defaultPatientId).single()
        .then(({ data }) => { if (data) setSelectedPatient(data) })
    }
  }, [open, profile, referringDoctorId, defaultPatientId])

  useEffect(() => {
    if (defaultPatientId || !patientSearch.trim()) { setPatientResults([]); return }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('patients').select('id, profiles(full_name, phone)')
        .ilike('profiles.full_name', `%${patientSearch}%`).limit(6)
      setPatientResults(data ?? [])
    }, 300)
    return () => clearTimeout(t)
  }, [patientSearch, defaultPatientId])

  function selectPatient(p: any) {
    setSelectedPatient(p)
    setValue('patient_id', p.id)
    setPatientResults([])
    setPatientSearch('')
  }

  const onSubmit = async (data: FormValues) => {
    if (!selfDoctorId) { toast.error('Referring doctor not found'); return }
    // Self-referral guard
    if (data.referred_to_doctor_id === selfDoctorId) {
      toast.error('Cannot refer to yourself')
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.from('referrals').insert({
        patient_id:            data.patient_id,
        referring_doctor_id:   selfDoctorId,
        referred_to_doctor_id: data.referred_to_doctor_id,
        reason:                data.reason,
        notes:                 data.notes || null,
        status:                'pending',
      })
      if (error) throw error

      await supabase.from('interactions').insert({
        patient_id:   data.patient_id,
        type:         'referral',
        title:        'Referral Created',
        description:  data.reason,
        triggered_by: profile!.id,
      })

      toast.success('Referral created successfully')
      reset(); setSelectedPatient(null); setPatientSearch('')
      onOpenChange(false); onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create referral')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Referral</DialogTitle>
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
                    </button>
                  ))}
                </div>
              )}
              {errors.patient_id && <p className="text-xs text-destructive">{errors.patient_id.message}</p>}
            </div>
          )}

          {/* Refer to */}
          <div className="space-y-1.5">
            <Label>Refer To</Label>
            <Controller name="referred_to_doctor_id" control={control} render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger><SelectValue placeholder="Select specialist…" /></SelectTrigger>
                <SelectContent>
                  {doctors
                    .filter((d) => d.id !== selfDoctorId) // exclude self
                    .map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        Dr. {d.profile?.full_name}
                        {d.specialization && (
                          <span className="text-muted-foreground ml-1.5 text-xs">— {d.specialization}</span>
                        )}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )} />
            {errors.referred_to_doctor_id && <p className="text-xs text-destructive">{errors.referred_to_doctor_id.message}</p>}
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <Label htmlFor="ref_reason">Reason for Referral</Label>
            <Textarea id="ref_reason" rows={2} placeholder="Clinical indication for referral…" {...register('reason')} />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="ref_notes">Additional Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea id="ref_notes" rows={2} {...register('notes')} />
          </div>

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Send Referral
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
