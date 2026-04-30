'use client'

import React, { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import TagInput from '@/components/shared/TagInput'
import { supabase } from '@/lib/supabase/client'
import { BLOOD_GROUP } from '@/lib/constants'

// ─────────────────────────────────────────────────────────────────────────────
// Schema
// ─────────────────────────────────────────────────────────────────────────────

const schema = z.object({
  blood_group: z.string().optional(),
  emergency_contact_name: z.string().min(1, 'Contact name is required'),
  emergency_contact_phone: z.string().min(7, 'Contact phone is required'),
  emergency_contact_relation: z.string().min(1, 'Relation is required'),
})

type FormValues = z.infer<typeof schema>

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface EmergencyProfileModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patientId: string
  onSuccess?: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function EmergencyProfileModal({
  open,
  onOpenChange,
  patientId,
  onSuccess,
}: EmergencyProfileModalProps) {
  const [loading, setLoading] = useState(false)
  const [allergies, setAllergies] = useState<string[]>([])
  const [criticalConditions, setCriticalConditions] = useState<string[]>([])

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('emergency_profiles')
        .upsert(
          {
            patient_id: patientId,
            blood_group: data.blood_group || null,
            allergies: allergies,
            critical_conditions: criticalConditions,
            emergency_contact_name: data.emergency_contact_name,
            emergency_contact_phone: data.emergency_contact_phone,
            emergency_contact_relation: data.emergency_contact_relation,
          },
          { onConflict: 'patient_id' }
        )

      if (error) throw error

      toast.success('Emergency profile saved successfully')
      reset()
      setAllergies([])
      setCriticalConditions([])
      onOpenChange(false)
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save emergency profile')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Emergency Profile</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Critical medical information shown instantly to doctors in emergencies.
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          {/* Blood Group */}
          <div className="space-y-1.5">
            <Label>Blood Group</Label>
            <Controller
              name="blood_group"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(BLOOD_GROUP).map((bg) => (
                      <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {/* Allergies */}
          <div className="space-y-1.5">
            <Label>
              Allergies
              <span className="ml-1 text-xs text-muted-foreground">(press Enter to add)</span>
            </Label>
            <TagInput
              value={allergies}
              onChange={setAllergies}
              placeholder="e.g. Penicillin, Latex…"
            />
          </div>

          {/* Critical Conditions */}
          <div className="space-y-1.5">
            <Label>
              Critical Conditions
              <span className="ml-1 text-xs text-muted-foreground">(press Enter to add)</span>
            </Label>
            <TagInput
              value={criticalConditions}
              onChange={setCriticalConditions}
              placeholder="e.g. Diabetes, Heart Disease…"
            />
          </div>

          {/* Emergency Contact */}
          <div className="border border-border rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium">Emergency Contact</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ec_name">Contact Name</Label>
                <Input id="ec_name" placeholder="Ramesh Sharma" {...register('emergency_contact_name')} />
                {errors.emergency_contact_name && (
                  <p className="text-xs text-destructive">{errors.emergency_contact_name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ec_phone">Contact Phone</Label>
                <Input id="ec_phone" placeholder="+91 98765 43210" {...register('emergency_contact_phone')} />
                {errors.emergency_contact_phone && (
                  <p className="text-xs text-destructive">{errors.emergency_contact_phone.message}</p>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ec_relation">Relation</Label>
              <Input id="ec_relation" placeholder="Father, Spouse…" {...register('emergency_contact_relation')} />
              {errors.emergency_contact_relation && (
                <p className="text-xs text-destructive">{errors.emergency_contact_relation.message}</p>
              )}
            </div>
          </div>

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save Emergency Profile
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
