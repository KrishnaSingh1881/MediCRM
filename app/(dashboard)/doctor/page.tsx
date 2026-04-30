'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { CalendarPlus, FileText, Users, Star } from 'lucide-react'

import StatCard from '@/components/shared/StatCard'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { cn } from '@/lib/utils'

const APPT_STATUS: Record<string, string> = {
  confirmed: 'bg-green-400/10 text-green-400 border-green-400/20',
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  completed: 'bg-primary/10 text-primary border-primary/20',
}

export default function DoctorDashboardPage() {
  const { profile } = useUser()
  const router      = useRouter()
  const [doctorId, setDoctorId]   = useState('')
  const [stats, setStats]         = useState({ avgRating: 0, pendingFollowUps: 0, pendingReferrals: 0 })
  const [followUps, setFollowUps] = useState<any[]>([])
  const [referrals, setReferrals] = useState<any[]>([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setDoctorId(data.id) })
  }, [profile?.id])

  // Today's appointments — Realtime
  const today = format(new Date(), 'yyyy-MM-dd')
  const loadAppts = useCallback(async (): Promise<any[]> => {
    if (!doctorId) return []
    const { data } = await supabase.from('appointments')
      .select('id, status, scheduled_at, reason, patient:patients(profile:profiles(full_name))')
      .eq('doctor_id', doctorId)
      .gte('scheduled_at', `${today}T00:00:00`)
      .lte('scheduled_at', `${today}T23:59:59`)
      .order('scheduled_at')
    return data ?? []
  }, [doctorId, today])

  const { data: todayAppts, reload: reloadAppts } = useRealtimeTable({
    table:    'appointments',
    filter:   doctorId ? `doctor_id=eq.${doctorId}` : undefined,
    onLoad:   loadAppts,
    onChange: () => reloadAppts(),
  })

  useEffect(() => {
    if (!doctorId) return
    const load = async () => {
      setLoading(true)
      const [fuRes, refRes, fbRes] = await Promise.all([
        supabase.from('follow_ups').select('id, scheduled_date, reason, patient:patients(profile:profiles(full_name))')
          .eq('doctor_id', doctorId).eq('status', 'pending').order('scheduled_date').limit(5),
        supabase.from('referrals').select('id', { count: 'exact', head: true })
          .eq('referred_to_doctor_id', doctorId).eq('status', 'pending'),
        supabase.from('feedback').select('rating')
          .in('appointment_id', (
            await supabase.from('appointments').select('id').eq('doctor_id', doctorId).then(({ data }) => (data ?? []).map((a: any) => a.id))
          )),
      ])
      const ratings = (fbRes.data ?? []).map((f: any) => f.rating)
      const avgRating = ratings.length ? parseFloat((ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length).toFixed(1)) : 0
      setStats({ avgRating, pendingFollowUps: (fuRes.data ?? []).length, pendingReferrals: refRes.count ?? 0 })
      setFollowUps(fuRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [doctorId])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, Dr. {profile?.full_name?.split(' ')[0]}</h1>
        <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Patients"    value={todayAppts.length}      accentColor="text-primary"    loading={!doctorId} />
        <StatCard label="Pending Follow-ups"  value={stats.pendingFollowUps} accentColor="text-amber-400"  loading={loading} />
        <StatCard label="Referrals Awaiting"  value={stats.pendingReferrals} accentColor="text-[#E09E80]"  loading={loading} />
        <StatCard label="Satisfaction Avg"    value={`${stats.avgRating} ⭐`} accentColor="text-green-400"  loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Today's Appointments — Realtime */}
        <div className="rounded-xl border border-border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Today's Schedule</p>
            <span className="flex items-center gap-1 text-xs text-green-400"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />Live</span>
          </div>
          {todayAppts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No appointments today.</p>
          ) : (
            <div className="space-y-2">
              {todayAppts.map((a: any) => (
                <div key={a.id} className="flex items-center justify-between gap-2 py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium">{a.patient?.profile?.full_name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(a.scheduled_at), 'h:mm a')}</p>
                  </div>
                  <span className={cn('text-[10px] font-bold uppercase rounded-full px-2 py-0.5 border', APPT_STATUS[a.status] ?? 'bg-muted')}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Next 5 follow-ups */}
        <div className="rounded-xl border border-border p-5 space-y-3">
          <p className="text-sm font-semibold">Upcoming Follow-ups</p>
          {followUps.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No pending follow-ups.</p>
          ) : (
            <div className="space-y-2">
              {followUps.map((f: any) => (
                <div key={f.id} className="flex items-center justify-between gap-2 py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium">{f.patient?.profile?.full_name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-40">{f.reason}</p>
                  </div>
                  <span className="text-xs font-medium text-amber-400 shrink-0">{format(new Date(f.scheduled_date), 'dd MMM')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button className="gap-2" onClick={() => router.push('/doctor/appointments')}>
          <CalendarPlus className="h-4 w-4" />New Appointment
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => router.push('/doctor/prescriptions/new')}>
          <FileText className="h-4 w-4" />New Prescription
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => router.push('/doctor/referrals')}>
          <Users className="h-4 w-4" />Referrals ({stats.pendingReferrals} pending)
        </Button>
      </div>
    </div>
  )
}
