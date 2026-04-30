'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, Activity } from 'lucide-react'
import { motion } from 'framer-motion'

import { supabase } from '@/lib/supabase/client'
import { BackgroundPaths } from '@/components/ui/background-paths'
import { GlowCard } from '@/components/ui/glow-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const TB = { rose: '#f43f5e', violet: '#a78bfa', blush: '#f9a8c9', sky: '#7dd3fc' }

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const signupSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z
      .string()
      .regex(/^\+?[0-9\s\-()]{7,15}$/, 'Enter a valid phone number')
      .optional()
      .or(z.literal('')),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

type SignupFormValues = z.infer<typeof signupSchema>

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function SignupPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    defaultValues: { full_name: '', email: '', phone: '', password: '', confirmPassword: '' },
  })

  const onSubmit = async (data: SignupFormValues) => {
    const parsed = signupSchema.safeParse(data)
    if (!parsed.success) {
      parsed.error.errors.forEach((e) => toast.error(e.message))
      return
    }

    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.full_name,
            phone: parsed.data.phone || null,
            role: 'patient', // All self-registered users are patients
          },
        },
      })

      if (error) {
        toast.error(error.message)
        return
      }

      toast.success('Account created! Signing you in…')

      // Sign in immediately after signup
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      })

      if (signInError) {
        toast.info('Account created. Please sign in.')
        router.push('/login')
        return
      }

      // Middleware will redirect to /patient
      router.push('/')
      router.refresh()
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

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
        className="w-full max-w-md"
      >
      <GlowCard glowColor="rose" customSize className="w-full p-8"
        style={{ background: 'rgba(13,20,36,0.80)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } as React.CSSProperties}
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})` }}>
            <Activity size={22} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100" style={{ fontFamily: "'Sora', 'DM Sans', sans-serif" }}>MediCRM</h1>
          <p className="text-sm mt-1 text-slate-400" style={{ fontFamily: "'DM Sans', sans-serif" }}>Create your patient account</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="full_name" className="text-slate-300 text-sm">Full Name</Label>
            <Input id="full_name" type="text" autoComplete="name" placeholder="Jane Doe"
              disabled={isLoading} aria-invalid={!!errors.full_name}
              className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
              {...register('full_name', { required: 'Full name is required' })} />
            {errors.full_name && <p className="text-xs mt-1 text-rose-400" role="alert">{errors.full_name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-slate-300 text-sm">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com"
              disabled={isLoading} aria-invalid={!!errors.email}
              className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
              {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' } })} />
            {errors.email && <p className="text-xs mt-1 text-rose-400" role="alert">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-slate-300 text-sm">Phone <span className="text-slate-500 font-normal">(optional)</span></Label>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210"
              disabled={isLoading} aria-invalid={!!errors.phone}
              className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
              {...register('phone')} />
            {errors.phone && <p className="text-xs mt-1 text-rose-400" role="alert">{errors.phone.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-slate-300 text-sm">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                placeholder="Min 8 characters" disabled={isLoading} aria-invalid={!!errors.password}
                className="pr-10 bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
                {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
              <button type="button" onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition-opacity text-slate-300"
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs mt-1 text-rose-400" role="alert">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-slate-300 text-sm">Confirm Password</Label>
            <div className="relative">
              <Input id="confirmPassword" type={showConfirm ? 'text' : 'password'} autoComplete="new-password"
                placeholder="••••••••" disabled={isLoading} aria-invalid={!!errors.confirmPassword}
                className="pr-10 bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
                {...register('confirmPassword', { required: 'Please confirm your password' })} />
              <button type="button" onClick={() => setShowConfirm(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition-opacity text-slate-300"
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}>
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs mt-1 text-rose-400" role="alert">{errors.confirmPassword.message}</p>}
          </div>

          <p className="text-xs rounded-xl px-3 py-2 text-slate-400 bg-white/5 border border-white/5">
            ℹ️ Self-registration creates a <strong className="text-slate-200">Patient</strong> account. Staff accounts (Doctors, Receptionists) are created by the admin.
          </p>

          <button type="submit" disabled={isLoading} id="signup-submit-btn"
            className="w-full mt-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40 text-white"
            style={{ background: `linear-gradient(135deg, #f43f5e, #a78bfa)`, fontFamily: "'Sora', sans-serif" }}>
            {isLoading ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /><span>Creating account…</span></>) : 'Create Account'}
          </button>

          <p className="text-center text-sm text-slate-400" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Already have an account?{' '}
            <Link href="/login" className="font-semibold hover:underline transition-colors" style={{ color: '#f9a8c9' }}>Sign in</Link>
            {' · '}
            <Link href="/doctor-signup" className="font-semibold hover:underline transition-colors" style={{ color: '#7dd3fc' }}>Doctor signup</Link>
          </p>
        </form>
      </GlowCard>
      </motion.div>
    </main>
  )
}
