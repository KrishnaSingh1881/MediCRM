import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * PATCH /api/billing/[id]  — Task 11.6
 * GET  /api/billing/[id]/pdf is in a separate route at [id]/pdf/route.ts
 */

const patchSchema = z.object({
  due_date: z.string().optional(),
  notes:    z.string().optional().nullable(),
  status:   z.enum(['pending', 'partial', 'paid', 'overdue', 'cancelled']).optional(),
})

interface Params { params: { id: string } }

export async function PATCH(request: Request, { params }: Params) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!['admin', 'receptionist'].includes(profile?.role ?? '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body   = await request.json()
    const result = patchSchema.safeParse(body)
    if (!result.success) return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 })

    const { error } = await supabase.from('bills').update(result.data).eq('id', params.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
