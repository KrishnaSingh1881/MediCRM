'use client'

import { useEffect, useState } from 'react'
import AppointmentsListPage from '@/components/modules/appointments/AppointmentsListPage'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'

export default function DoctorAppointmentsPage() {
  const { profile } = useUser()
  const [doctorId, setDoctorId] = useState<string | undefined>()

  useEffect(() => {
    if (!profile?.id) return
    supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setDoctorId(data.id) })
  }, [profile?.id])

  if (!doctorId) return <div className="py-10 text-center text-muted-foreground text-sm animate-pulse">Loading appointments…</div>

  return <AppointmentsListPage doctorId={doctorId} canCreate={false} />
}
