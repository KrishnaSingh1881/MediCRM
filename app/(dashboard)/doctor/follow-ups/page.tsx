'use client'

import { useState, useEffect } from 'react'
import FollowUpsListPage from '@/components/modules/follow-ups/FollowUpsListPage'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'

export default function DoctorFollowUpsPage() {
  const { profile } = useUser()
  const [doctorId, setDoctorId] = useState<string | undefined>()

  useEffect(() => {
    if (!profile?.id) return
    supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setDoctorId(data.id) })
  }, [profile?.id])

  if (!doctorId) return <div className="py-10 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>
  return <FollowUpsListPage doctorId={doctorId} />
}
