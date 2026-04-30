'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Loader2, Activity } from 'lucide-react'
import { motion } from 'framer-motion'

import { supabase } from '@/lib/supabase/client'
import { BackgroundPaths } from '@/components/ui/background-paths'
import { GlowCard } from '@/components/ui/glow-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// ─── Validation schema (unchanged) ────────────────────────────────────────────
const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})
type LoginFormValues = z.infer<typeof loginSchema>

// ─── Twilight Blossom tokens ───────────────────────────────────────────────────
const TB = {
  rose:   '#f43f5e',
  violet: '#a78bfa',
  blush:  '#f9a8c9',
  sky:    '#7dd3fc',
}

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

  // Auth logic unchanged
  const onSubmit = async (data: LoginFormValues) => {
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
      if (error) { toast.error(error.message); return }
      router.push('/')
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
      {/* Ambient gradient */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0b0f1a] via-[#0d1424] to-[#0f0b1e]" />
      {/* Animated paths */}
      <div className="absolute inset-0 -z-10 opacity-30 pointer-events-none">
        <BackgroundPaths title="" />
      </div>

      {/* Login card using GlowCard */}
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, type: 'spring', stiffness: 180, damping: 24 }}
        className="w-full max-w-md"
      >
        <GlowCard
          glowColor="violet"
          customSize
          className="w-full p-8"
          style={{
            background: 'rgba(13,20,36,0.80)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
          } as React.CSSProperties}
        >
          {/* Logo mark */}
          <div className="flex flex-col items-center mb-8">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})` }}
            >
              <Activity size={22} className="text-white" />
            </div>
            <h1
              className="text-3xl font-bold tracking-tight text-slate-100"
              style={{ fontFamily: "'Sora', 'DM Sans', sans-serif" }}
            >
              MediCRM
            </h1>
            <p className="text-sm mt-1 text-slate-400" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Sign in to your account
            </p>
          </div>

          {/* Form — all logic preserved */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-slate-300 text-sm"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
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
                className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                })}
              />
              {errors.email && (
                <p id="email-error" className="text-xs mt-1 text-rose-400" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-slate-300 text-sm"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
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
                className="bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-rose-400/40"
                {...register('password', { required: 'Password is required' })}
              />
              {errors.password && (
                <p id="password-error" className="text-xs mt-1 text-rose-400" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40"
              style={{
                background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})`,
                color: '#fff',
                fontFamily: "'Sora', sans-serif",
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

            {/* Links */}
            <p
              className="text-center text-sm text-slate-400"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Don&apos;t have an account?{' '}
              <Link
                href="/signup"
                className="font-semibold hover:underline transition-colors"
                style={{ color: TB.blush }}
              >
                Patient signup
              </Link>
              {' · '}
              <Link
                href="/doctor-signup"
                className="font-semibold hover:underline transition-colors"
                style={{ color: TB.sky }}
              >
                Doctor signup
              </Link>
            </p>
          </form>
        </GlowCard>
      </motion.div>
    </main>
  )
}
