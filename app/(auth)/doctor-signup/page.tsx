'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, Stethoscope } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const doctorSignupSchema = z
  .object({
    full_name:        z.string().min(2, 'Full name must be at least 2 characters'),
    email:            z.string().email('Enter a valid email address'),
    phone:            z.string().min(7, 'Enter a valid phone number'),
    specialization:   z.string().min(2, 'Specialization is required'),
    qualification:    z.string().min(2, 'Qualification is required (e.g. MBBS, MD)'),
    experience_years: z.coerce.number().min(0, 'Experience must be 0 or more').max(60),
    consultation_fee: z.coerce.number().min(1, 'Consultation fee is required'),
    password:         z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword:  z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

type DoctorSignupValues = z.infer<typeof doctorSignupSchema>

const SPECIALIZATIONS = [
  'General Physician', 'Cardiologist', 'Dermatologist', 'Neurologist',
  'Orthopedic Surgeon', 'Pediatrician', 'Psychiatrist', 'Gynecologist',
  'Ophthalmologist', 'ENT Specialist', 'Urologist', 'Oncologist',
  'Endocrinologist', 'Gastroenterologist', 'Pulmonologist', 'Other',
]

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function DoctorSignupPage() {
  const router = useRouter()
  const [isLoading, setIsLoading]   = useState(false)
  const [showPwd, setShowPwd]       = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DoctorSignupValues>({
    defaultValues: {
      full_name: '', email: '', phone: '',
      specialization: '', qualification: '',
      experience_years: 0, consultation_fee: 0,
      password: '', confirmPassword: '',
    },
  })

  const onSubmit = async (data: DoctorSignupValues) => {
    const parsed = doctorSignupSchema.safeParse(data)
    if (!parsed.success) {
      parsed.error.errors.forEach(e => toast.error(e.message))
      return
    }

    setIsLoading(true)
    try {
      // Use the admin create-user API route — this creates auth user + profile + doctors row
      const res = await fetch('/api/doctor/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })

      const json = await res.json()

      if (!res.ok) {
        toast.error(json.error ?? 'Registration failed')
        return
      }

      toast.success('Registration submitted! An admin will approve your account.')
      router.push('/login')
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const fieldStyle = { color: '#F3F4D7' }
  const errStyle   = { color: '#C76668' }

  return (
    <main
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ backgroundColor: 'var(--deep-night)' }}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-8 shadow-2xl"
        style={{ backgroundColor: '#162147' }}
      >
        {/* Header */}
        <div className="flex flex-col items-center mb-6">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
            style={{ backgroundColor: 'rgba(224,158,128,0.15)' }}
          >
            <Stethoscope className="h-6 w-6" style={{ color: '#E09E80' }} />
          </div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-playfair), serif', color: '#F3F4D7' }}
          >
            Doctor Registration
          </h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(243,244,215,0.55)' }}>
            Join MediCRM as a healthcare provider
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name" style={fieldStyle}>Full Name</Label>
            <Input id="full_name" placeholder="Dr. Jane Smith" disabled={isLoading}
              {...register('full_name', { required: true })} />
            {errors.full_name && <p style={errStyle} className="text-xs" role="alert">{errors.full_name.message}</p>}
          </div>

          {/* Email + Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email" style={fieldStyle}>Email</Label>
              <Input id="email" type="email" placeholder="doctor@example.com" disabled={isLoading}
                {...register('email', { required: true })} />
              {errors.email && <p style={errStyle} className="text-xs" role="alert">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone" style={fieldStyle}>Phone</Label>
              <Input id="phone" type="tel" placeholder="+91 98765 43210" disabled={isLoading}
                {...register('phone', { required: true })} />
              {errors.phone && <p style={errStyle} className="text-xs" role="alert">{errors.phone.message}</p>}
            </div>
          </div>

          {/* Specialization */}
          <div className="space-y-1.5">
            <Label htmlFor="specialization" style={fieldStyle}>Specialization</Label>
            <select
              id="specialization"
              disabled={isLoading}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: '#F3F4D7', borderColor: 'rgba(255,255,255,0.12)' }}
              {...register('specialization', { required: true })}
            >
              <option value="">Select specialization…</option>
              {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {errors.specialization && <p style={errStyle} className="text-xs" role="alert">{errors.specialization.message}</p>}
          </div>

          {/* Qualification */}
          <div className="space-y-1.5">
            <Label htmlFor="qualification" style={fieldStyle}>Qualification</Label>
            <Input id="qualification" placeholder="MBBS, MD (Cardiology)" disabled={isLoading}
              {...register('qualification', { required: true })} />
            {errors.qualification && <p style={errStyle} className="text-xs" role="alert">{errors.qualification.message}</p>}
          </div>

          {/* Experience + Fee */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="experience_years" style={fieldStyle}>Experience (years)</Label>
              <Input id="experience_years" type="number" min={0} max={60} placeholder="5" disabled={isLoading}
                {...register('experience_years', { required: true, valueAsNumber: true })} />
              {errors.experience_years && <p style={errStyle} className="text-xs" role="alert">{errors.experience_years.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consultation_fee" style={fieldStyle}>Consultation Fee (₹)</Label>
              <Input id="consultation_fee" type="number" min={1} placeholder="500" disabled={isLoading}
                {...register('consultation_fee', { required: true, valueAsNumber: true })} />
              {errors.consultation_fee && <p style={errStyle} className="text-xs" role="alert">{errors.consultation_fee.message}</p>}
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password" style={fieldStyle}>Password</Label>
            <div className="relative">
              <Input id="password" type={showPwd ? 'text' : 'password'} placeholder="Min 8 characters"
                disabled={isLoading} className="pr-10"
                {...register('password', { required: true })} />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                style={{ color: '#F3F4D7' }} aria-label="Toggle password">
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p style={errStyle} className="text-xs" role="alert">{errors.password.message}</p>}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" style={fieldStyle}>Confirm Password</Label>
            <div className="relative">
              <Input id="confirmPassword" type={showConfirm ? 'text' : 'password'} placeholder="••••••••"
                disabled={isLoading} className="pr-10"
                {...register('confirmPassword', { required: true })} />
              <button type="button" onClick={() => setShowConfirm(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                style={{ color: '#F3F4D7' }} aria-label="Toggle confirm password">
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && <p style={errStyle} className="text-xs" role="alert">{errors.confirmPassword.message}</p>}
          </div>

          {/* Note */}
          <p className="text-xs rounded-lg px-3 py-2"
            style={{ color: 'rgba(243,244,215,0.5)', backgroundColor: 'rgba(255,255,255,0.04)' }}>
            ℹ️ Your account will be created as <strong>inactive</strong>. An admin must activate it
            before you can log in and see patients.
          </p>

          {/* Submit */}
          <button type="submit" disabled={isLoading} id="doctor-signup-submit"
            className="w-full py-2.5 px-4 rounded-lg font-semibold text-sm transition-opacity flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#E09E80', color: '#030029' }}>
            {isLoading ? (
              <><Loader2 className="h-4 w-4 animate-spin" /><span>Submitting…</span></>
            ) : 'Register as Doctor'}
          </button>

          <p className="text-center text-sm" style={{ color: 'rgba(243,244,215,0.6)' }}>
            Already registered?{' '}
            <Link href="/login" className="font-semibold hover:underline" style={{ color: '#E09E80' }}>
              Sign in
            </Link>
            {' · '}
            <Link href="/signup" className="font-semibold hover:underline" style={{ color: '#E09E80' }}>
              Patient signup
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
