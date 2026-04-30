'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, Stethoscope } from 'lucide-react'
import { motion } from 'framer-motion'

import { BackgroundPaths } from '@/components/ui/background-paths'
import { GlowCard } from '@/components/ui/glow-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const TB = { rose: '#f43f5e', violet: '#a78bfa', blush: '#f9a8c9', sky: '#7dd3fc' }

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
    <main className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0b0f1a] via-[#0d1424] to-[#0f0b1e]" />
      <div className="absolute inset-0 -z-10 opacity-30 pointer-events-none">
        <BackgroundPaths title="" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, type: 'spring', stiffness: 180, damping: 24 }}
        className="w-full max-w-lg"
      >
      <GlowCard glowColor="violet" customSize className="w-full p-8"
        style={{ background: 'rgba(13,20,36,0.80)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } as React.CSSProperties}
      >
        {/* Header */}
        <div className="flex flex-col items-center mb-6">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
            style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})` }}
          >
            <Stethoscope className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100" style={{ fontFamily: "'Sora', 'DM Sans', sans-serif" }}>Doctor Registration</h1>
          <p className="text-sm mt-1 text-slate-400" style={{ fontFamily: "'DM Sans', sans-serif" }}>Join MediCRM as a healthcare provider</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="full_name" className="text-slate-300 text-sm">Full Name</Label>
            <Input id="full_name" placeholder="Dr. Jane Smith" disabled={isLoading}
              className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
              {...register('full_name', { required: true })} />
            {errors.full_name && <p className="text-xs text-rose-400" role="alert">{errors.full_name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-slate-300 text-sm">Email</Label>
              <Input id="email" type="email" placeholder="doctor@example.com" disabled={isLoading}
                className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
                {...register('email', { required: true })} />
              {errors.email && <p className="text-xs text-rose-400" role="alert">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-slate-300 text-sm">Phone</Label>
              <Input id="phone" type="tel" placeholder="+91 98765 43210" disabled={isLoading}
                className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
                {...register('phone', { required: true })} />
              {errors.phone && <p className="text-xs text-rose-400" role="alert">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="specialization" className="text-slate-300 text-sm">Specialization</Label>
            <select id="specialization" disabled={isLoading}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/40 text-slate-100"
              style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.10)' }}
              {...register('specialization', { required: true })}>
              <option value="" style={{ background: '#0d1424' }}>Select specialization…</option>
              {SPECIALIZATIONS.map(s => <option key={s} value={s} style={{ background: '#0d1424' }}>{s}</option>)}
            </select>
            {errors.specialization && <p className="text-xs text-rose-400" role="alert">{errors.specialization.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qualification" className="text-slate-300 text-sm">Qualification</Label>
            <Input id="qualification" placeholder="MBBS, MD (Cardiology)" disabled={isLoading}
              className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
              {...register('qualification', { required: true })} />
            {errors.qualification && <p className="text-xs text-rose-400" role="alert">{errors.qualification.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="experience_years" className="text-slate-300 text-sm">Experience (yrs)</Label>
              <Input id="experience_years" type="number" min={0} max={60} placeholder="5" disabled={isLoading}
                className="bg-white/5 border-white/10 text-slate-100"
                {...register('experience_years', { required: true, valueAsNumber: true })} />
              {errors.experience_years && <p className="text-xs text-rose-400" role="alert">{errors.experience_years.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consultation_fee" className="text-slate-300 text-sm">Consult Fee (₹)</Label>
              <Input id="consultation_fee" type="number" min={1} placeholder="500" disabled={isLoading}
                className="bg-white/5 border-white/10 text-slate-100"
                {...register('consultation_fee', { required: true, valueAsNumber: true })} />
              {errors.consultation_fee && <p className="text-xs text-rose-400" role="alert">{errors.consultation_fee.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-slate-300 text-sm">Password</Label>
            <div className="relative">
              <Input id="password" type={showPwd ? 'text' : 'password'} placeholder="Min 8 characters"
                disabled={isLoading} className="pr-10 bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
                {...register('password', { required: true })} />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 text-slate-300"
                aria-label="Toggle password">
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-rose-400" role="alert">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-slate-300 text-sm">Confirm Password</Label>
            <div className="relative">
              <Input id="confirmPassword" type={showConfirm ? 'text' : 'password'} placeholder="••••••••"
                disabled={isLoading} className="pr-10 bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500"
                {...register('confirmPassword', { required: true })} />
              <button type="button" onClick={() => setShowConfirm(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 text-slate-300"
                aria-label="Toggle confirm password">
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs text-rose-400" role="alert">{errors.confirmPassword.message}</p>}
          </div>

          <p className="text-xs rounded-xl px-3 py-2 text-slate-400 bg-white/5 border border-white/5">
            ℹ️ Your account will be created as <strong className="text-slate-200">inactive</strong>. An admin must activate it before you can log in and see patients.
          </p>

          <button type="submit" disabled={isLoading} id="doctor-signup-submit"
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/40"
            style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})`, fontFamily: "'Sora', sans-serif" }}>
            {isLoading ? (<><Loader2 className="h-4 w-4 animate-spin" /><span>Submitting…</span></>) : 'Register as Doctor'}
          </button>

          <p className="text-center text-sm text-slate-400" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Already registered?{' '}
            <Link href="/login" className="font-semibold hover:underline" style={{ color: TB.blush }}>Sign in</Link>
            {' · '}
            <Link href="/signup" className="font-semibold hover:underline" style={{ color: TB.sky }}>Patient signup</Link>
          </p>
        </form>
      </GlowCard>
      </motion.div>
    </main>
  )
}
