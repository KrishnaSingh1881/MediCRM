'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import { supabase } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormValues = z.infer<typeof loginSchema>

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: LoginFormValues) => {
    // Client-side zod validation (belt-and-suspenders on top of react-hook-form)
    const parsed = loginSchema.safeParse(data)
    if (!parsed.success) {
      parsed.error.errors.forEach((e) => toast.error(e.message))
      return
    }

    setIsLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      })

      if (error) {
        // Surface the Supabase error message directly — it's already user-friendly
        // e.g. "Invalid login credentials", "Email not confirmed", etc.
        toast.error(error.message)
        return
      }

      // Middleware will read the session cookie and redirect to the correct
      // role-based dashboard. We just push to "/" as the entry point.
      router.push('/')
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: 'var(--deep-night)' }}
    >
      {/* Card */}
      <div
        className="w-full max-w-md rounded-2xl p-8 shadow-2xl"
        style={{ backgroundColor: '#162147' }}
      >
        {/* Heading */}
        <h1
          className="text-3xl font-bold text-center mb-2 tracking-tight"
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
          Sign in to your account
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {/* Email field */}
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              style={{ color: '#F3F4D7' }}
            >
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={isLoading}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
            />
            {errors.email && (
              <p
                id="email-error"
                className="text-xs mt-1"
                style={{ color: '#C76668' }}
                role="alert"
              >
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <Label
              htmlFor="password"
              style={{ color: '#F3F4D7' }}
            >
              Password
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={isLoading}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password', {
                required: 'Password is required',
              })}
            />
            {errors.password && (
              <p
                id="password-error"
                className="text-xs mt-1"
                style={{ color: '#C76668' }}
                role="alert"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-2.5 px-4 rounded-lg font-semibold text-sm transition-opacity duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{
              backgroundColor: '#E09E80',
              color: '#030029',
              // Focus ring matches peach
              // @ts-expect-error CSS custom property
              '--tw-ring-color': '#E09E80',
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Signing in…</span>
              </>
            ) : (
              'Sign in'
            )}
          </button>

          {/* Link to signup */}
          <p className="text-center text-sm" style={{ color: 'rgba(243, 244, 215, 0.6)' }}>
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="font-semibold hover:underline transition-colors"
              style={{ color: '#E09E80' }}>
              Patient signup
            </Link>
            {' · '}
            <Link href="/doctor-signup" className="font-semibold hover:underline transition-colors"
              style={{ color: '#E09E80' }}>
              Doctor signup
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
