import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceRoleClient } from '@/lib/supabase/server'

/**
 * POST /api/doctor/register
 *
 * Public endpoint — no auth required.
 * Creates an auth user, profile (role=doctor), and doctors row (is_active=false).
 * Admin must activate the doctor before they can log in.
 */

const schema = z.object({
  full_name:        z.string().min(2),
  email:            z.string().email(),
  phone:            z.string().min(7),
  specialization:   z.string().min(2),
  qualification:    z.string().min(2),
  experience_years: z.coerce.number().min(0),
  consultation_fee: z.coerce.number().min(1),
  password:         z.string().min(8),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const result = schema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.format() },
        { status: 400 }
      )
    }

    const { full_name, email, phone, specialization, qualification, experience_years, consultation_fee, password } = result.data

    const admin = createServiceRoleClient()

    // 1. Create auth user
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, phone, role: 'doctor' },
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    const userId = authData.user.id

    // 2. Ensure profile row exists (trigger should have fired, but upsert to be safe)
    const { error: profileError } = await admin.from('profiles').upsert({
      id:        userId,
      email,
      full_name,
      phone,
      role:      'doctor',
    }, { onConflict: 'id' })

    if (profileError) {
      console.error('Profile upsert error:', profileError)
    }

    // 3. Create doctors row — is_active=false until admin approves
    const { error: doctorError } = await admin.from('doctors').insert({
      profile_id:       userId,
      specialization,
      qualification,
      experience_years,
      consultation_fee,
      is_active:        false, // Requires admin activation
    })

    if (doctorError) {
      console.error('Doctor insert error:', doctorError)
      return NextResponse.json(
        { error: 'Account created but doctor profile failed: ' + doctorError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: 'Doctor registration successful. Awaiting admin activation.',
    }, { status: 201 })

  } catch (error) {
    console.error('API [doctor/register] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
