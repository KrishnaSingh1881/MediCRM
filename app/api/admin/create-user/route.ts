import { createSupabaseServerClient, createServiceRoleClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * API Route: POST /api/admin/create-user
 * 
 * Allows an Admin to create new user accounts for Doctors, Receptionists, 
 * or Patients using the Supabase Auth Admin API.
 * 
 * Task 3.3 Implementation.
 */

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(1, 'Full name is required'),
  role: z.enum(['admin', 'doctor', 'receptionist', 'patient']),
  phone: z.string().optional(),
})

export async function POST(request: Request) {
  try {
    // 1. Authenticate the requester
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Authorize: only admins can create users
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profileError || profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    // 3. Parse and validate the request body
    const body = await request.json()
    const result = createUserSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })
    }

    const { email, password, full_name, role, phone } = result.data

    // 4. Create the user using the Service Role client (bypasses RLS/Auth restrictions)
    const adminClient = createServiceRoleClient()
    
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm so they don't have to check email in this demo/internal app
      user_metadata: { 
        full_name, 
        role,
        phone
      },
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 500 })
    }

    // 5. Trigger handles profile creation, but we can verify or return the new profile
    // We fetch the profile to ensure the trigger has finished and to return the complete object.
    const { data: newProfile, error: newProfileError } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single()

    if (newProfileError) {
      // It might take a millisecond for the trigger to fire; in a real app we might retry 
      // or just trust the trigger. For now, we return the user ID at least.
      return NextResponse.json({ 
        message: 'User created, but profile fetch failed (may be pending trigger)', 
        user: authData.user 
      }, { status: 201 })
    }

    return NextResponse.json({ 
      message: 'User and profile created successfully', 
      user: authData.user,
      profile: newProfile
    }, { status: 201 })

  } catch (error) {
    console.error('API [create-user] Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
