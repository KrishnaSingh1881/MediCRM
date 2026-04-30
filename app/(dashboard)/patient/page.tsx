'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { Calendar, FileText, Receipt, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import StatCard from '@/components/shared/StatCard'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { cn } from '@/lib/utils'

const INTERACTION_DOT: Record<string, string> = {
  appointment: 'bg-primary', prescription: 'bg-[#E09E80]', billing: 'bg-green-400',
  reminder: 'bg-cyan-400', referral: 'bg-purple-400', feedback: 'bg-rose-400',
}

export default function PatientDashboardPage() {
  const { profile } = useUser()
  const router      = useRouter()
  const [patientId, setPatientId]         = useState('')
  const [nextAppt, setNextAppt]           = useState<any | null>(null)
  const [stats, setStats]                 = useState({ prescriptions: 0, balance: 0 })
  const [interactions, setInteractions]   = useState<any[]>([])
  const [loading, setLoading]             = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    supabase.from('patients').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setPatientId(data.id) })
  }, [profile?.id])

  // Next appointment — Realtime
  const loadNextAppt = useCallback(async (): Promise<any[]> => {
    if (!patientId) return []
    const { data } = await supabase.from('appointments')
      .select('id, status, scheduled_at, reason, doctor:doctors(*, profile:profiles(full_name))')
      .eq('patient_id', patientId)
      .in('status', ['pending', 'confirmed'])
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at')
      .limit(1)
    return data ?? []
  }, [patientId])

  const { data: apptArr, reload: reloadAppt } = useRealtimeTable({
    table:    'appointments',
    filter:   patientId ? `patient_id=eq.${patientId}` : undefined,
    onLoad:   loadNextAppt,
    onChange: () => reloadAppt(),
  })

  useEffect(() => {
    setNextAppt(apptArr[0] ?? null)
  }, [apptArr])

  useEffect(() => {
    if (!patientId) return
    const load = async () => {
      setLoading(true)
      const [rxRes, billsRes, intRes] = await Promise.all([
        supabase.from('prescriptions').select('id', { count: 'exact', head: true })
          .eq('patient_id', patientId).gte('valid_until', format(new Date(), 'yyyy-MM-dd')),
        supabase.from('bills').select('total_amount, paid_amount')
          .eq('patient_id', patientId).neq('status', 'paid'),
        supabase.from('interactions').select('id, type, title, description, created_at')
          .eq('patient_id', patientId).order('created_at', { ascending: false }).limit(5),
      ])
      const balance = (billsRes.data ?? []).reduce((s: number, b: any) => s + (b.total_amount - b.paid_amount), 0)
      setStats({ prescriptions: rxRes.count ?? 0, balance })
      setInteractions(intRes.data ?? [])
      setLoading(false)
    }
    load()
  }, [patientId])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {profile?.full_name?.split(' ')[0]}</h1>
        <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
      </div>

      {/* Next Appointment card */}
      {nextAppt ? (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-primary uppercase tracking-wide font-semibold">Next Appointment</p>
            <p className="text-xl font-bold">{format(new Date(nextAppt.scheduled_at), 'EEEE, dd MMMM')}</p>
            <p className="text-sm text-muted-foreground">{format(new Date(nextAppt.scheduled_at), 'h:mm a')} · Dr. {nextAppt.doctor?.profile?.full_name ?? '—'}</p>
            {nextAppt.reason && <p className="text-xs text-muted-foreground">{nextAppt.reason}</p>}
          </div>
          <Calendar className="h-10 w-10 text-primary opacity-40 shrink-0" />
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-muted/20 p-5 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">No upcoming appointments</p>
          <Button size="sm" className="gap-2" onClick={() => router.push('/patient/appointments')}>
            <Calendar className="h-4 w-4" />Book Appointment
          </Button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Active Prescriptions" value={stats.prescriptions} accentColor="text-[#E09E80]" loading={loading} />
        <StatCard label="Outstanding Balance"  value={`₹${stats.balance.toLocaleString('en-IN')}`} accentColor={stats.balance > 0 ? 'text-destructive' : 'text-green-400'} loading={loading} />
      </div>

      {/* Recent Interaction timeline */}
      <div className="rounded-xl border border-border p-5 space-y-3">
        <p className="text-sm font-semibold">Recent Activity</p>
        {interactions.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">No recent activity.</p>
        ) : (
          <div className="space-y-3">
            {interactions.map((i: any) => (
              <div key={i.id} className="flex items-start gap-3">
                <div className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', INTERACTION_DOT[i.type] ?? 'bg-muted')} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{i.title}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(i.created_at), 'dd MMM yyyy, h:mm a')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Prescriptions', icon: FileText, path: '/patient/prescriptions' },
          { label: 'Bills',         icon: Receipt,   path: '/patient/billing' },
          { label: 'Appointments',  icon: Calendar,  path: '/patient/appointments' },
        ].map(({ label, icon: Icon, path }) => (
          <button key={path} onClick={() => router.push(path)}
            className="rounded-xl border border-border bg-card p-4 flex flex-col items-center gap-2 hover:bg-muted/40 transition-colors">
            <Icon className="h-6 w-6 text-muted-foreground" />
            <span className="text-xs font-medium">{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
