'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff } from 'lucide-react'

import { supabase } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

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
    <main
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ backgroundColor: 'var(--deep-night)' }}
    >
      {/* Card */}
      <div
        className="w-full max-w-md rounded-2xl p-8 shadow-2xl"
        style={{ backgroundColor: '#162147' }}
      >
        {/* Heading */}
        <h1
          className="text-3xl font-bold text-center mb-1 tracking-tight"
          style={{
            fontFamily: 'var(--font-playfair), serif',
            color: '#F3F4D7',
          }}
        >
          MediCRM
        </h1>
        <p
          className="text-center text-sm mb-8"
          style={{ color: 'rgba(243, 244, 215, 0.6)' }}
        >
          Create your patient account
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name" style={{ color: '#F3F4D7' }}>
              Full Name
            </Label>
            <Input
              id="full_name"
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              disabled={isLoading}
              aria-invalid={!!errors.full_name}
              {...register('full_name', { required: 'Full name is required' })}
            />
            {errors.full_name && (
              <p className="text-xs mt-1" style={{ color: '#C76668' }} role="alert">
                {errors.full_name.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email" style={{ color: '#F3F4D7' }}>
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={isLoading}
              aria-invalid={!!errors.email}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
            />
            {errors.email && (
              <p className="text-xs mt-1" style={{ color: '#C76668' }} role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Phone (optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="phone" style={{ color: '#F3F4D7' }}>
              Phone{' '}
              <span style={{ color: 'rgba(243, 244, 215, 0.45)', fontWeight: 400 }}>
                (optional)
              </span>
            </Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              disabled={isLoading}
              aria-invalid={!!errors.phone}
              {...register('phone')}
            />
            {errors.phone && (
              <p className="text-xs mt-1" style={{ color: '#C76668' }} role="alert">
                {errors.phone.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="password" style={{ color: '#F3F4D7' }}>
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min 8 characters"
                disabled={isLoading}
                aria-invalid={!!errors.password}
                className="pr-10"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition-opacity"
                style={{ color: '#F3F4D7' }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs mt-1" style={{ color: '#C76668' }} role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" style={{ color: '#F3F4D7' }}>
              Confirm Password
            </Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••"
                disabled={isLoading}
                aria-invalid={!!errors.confirmPassword}
                className="pr-10"
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition-opacity"
                style={{ color: '#F3F4D7' }}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs mt-1" style={{ color: '#C76668' }} role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Role note */}
          <p
            className="text-xs rounded-lg px-3 py-2"
            style={{
              color: 'rgba(243, 244, 215, 0.55)',
              backgroundColor: 'rgba(255,255,255,0.05)',
            }}
          >
            ℹ️ Self-registration creates a <strong>Patient</strong> account. Staff accounts
            (Doctors, Receptionists) are created by the admin.
          </p>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            id="signup-submit-btn"
            className="w-full mt-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-opacity duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{
              backgroundColor: '#E09E80',
              color: '#030029',
              // @ts-expect-error CSS custom property
              '--tw-ring-color': '#E09E80',
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Creating account…</span>
              </>
            ) : (
              'Create Account'
            )}
          </button>

          {/* Link back to login */}
          <p className="text-center text-sm" style={{ color: 'rgba(243, 244, 215, 0.6)' }}>
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold hover:underline transition-colors"
              style={{ color: '#E09E80' }}
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
