'use client'

import React, { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { supabase } from '@/lib/supabase/client'

const schema = z.object({
  full_name: z.string().min(2, 'Name required'),
  email: z.string().email('Valid email required'),
  phone: z.string().min(7, 'Phone required'),
  specialization: z.string().min(2, 'Specialization required'),
  qualification: z.string().optional(),
  experience_years: z.coerce.number().min(0).max(60),
  consultation_fee: z.coerce.number().min(0),
  bio: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface AddDoctorModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export default function AddDoctorModal({ open, onOpenChange, onSuccess }: AddDoctorModalProps) {
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { experience_years: 0, consultation_fee: 500 },
  })

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      // 1. Create auth user + profile
      const res = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: data.full_name,
          email: data.email,
          phone: data.phone,
          role: 'doctor',
          password: `MediCRM@${Math.random().toString(36).slice(-8)}`,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed to create account')

      // 2. Insert into doctors table
      const { error } = await supabase.from('doctors').insert({
        profile_id: result.profile.id,
        specialization: data.specialization,
        qualification: data.qualification || null,
        experience_years: data.experience_years,
        consultation_fee: data.consultation_fee,
        bio: data.bio || null,
        is_active: true,
      })
      if (error) throw error

      toast.success(`Dr. ${data.full_name} added successfully`)
      reset()
      onOpenChange(false)
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add doctor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Doctor</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="d_name">Full Name</Label>
              <Input id="d_name" placeholder="Dr. Arjun Mehta" {...register('full_name')} />
              {errors.full_name && <p className="text-xs text-destructive">{errors.full_name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_email">Email</Label>
              <Input id="d_email" type="email" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_phone">Phone</Label>
              <Input id="d_phone" {...register('phone')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_spec">Specialization</Label>
              <Input id="d_spec" placeholder="Cardiology" {...register('specialization')} />
              {errors.specialization && <p className="text-xs text-destructive">{errors.specialization.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_qual">Qualification</Label>
              <Input id="d_qual" placeholder="MBBS, MD" {...register('qualification')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_exp">Experience (years)</Label>
              <Input id="d_exp" type="number" min={0} {...register('experience_years')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_fee">Consultation Fee (₹)</Label>
              <Input id="d_fee" type="number" min={0} {...register('consultation_fee')} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="d_bio">Bio <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Textarea id="d_bio" rows={3} {...register('bio')} />
            </div>
          </div>
          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Add Doctor
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
