'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { UserPlus, Receipt } from 'lucide-react'
import { toast } from 'sonner'

import StatCard from '@/components/shared/StatCard'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { cn } from '@/lib/utils'

const APPT_STATUS: Record<string, string> = {
  confirmed: 'bg-green-400/10 text-green-400 border-green-400/20',
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  completed: 'bg-primary/10 text-primary border-primary/20',
}

export default function ReceptionistDashboardPage() {
  const router  = useRouter()
  const [stats, setStats] = useState({ pendingBills: 0, overdueBills: 0 })
  const today   = format(new Date(), 'yyyy-MM-dd')

  const loadAppts = useCallback(async (): Promise<any[]> => {
    const { data } = await supabase.from('appointments')
      .select('id, status, scheduled_at, reason, patient:patients(profile:profiles(full_name)), doctor:doctors(profile:profiles(full_name))')
      .gte('scheduled_at', `${today}T00:00:00`).lte('scheduled_at', `${today}T23:59:59`)
      .order('scheduled_at')
    return data ?? []
  }, [today])

  const { data: appts, reload } = useRealtimeTable({
    table:    'appointments',
    filter:   `scheduled_at=gte.${today}T00:00:00`,
    onLoad:   loadAppts,
    onChange: () => reload(),
  })

  useEffect(() => {
    const load = async () => {
      const [pendingRes, overdueRes] = await Promise.all([
        supabase.from('bills').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('bills').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
      ])
      setStats({ pendingBills: pendingRes.count ?? 0, overdueBills: overdueRes.count ?? 0 })
    }
    load()
  }, [])

  const checkIn = async (id: string) => {
    const { error } = await supabase.from('appointments').update({ status: 'confirmed' }).eq('id', id).eq('status', 'pending')
    if (error) { toast.error('Check-in failed'); return }
    toast.success('Patient checked in')
    reload()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reception Desk</h1>
        <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Today's Appointments" value={appts.length}         accentColor="text-primary"   />
        <StatCard label="Confirmed"            value={appts.filter((a: any) => a.status === 'confirmed').length} accentColor="text-green-400" />
        <StatCard label="Pending Bills"        value={stats.pendingBills}   accentColor="text-amber-400" />
        <StatCard label="Overdue Bills"        value={stats.overdueBills}   accentColor="text-destructive" />
      </div>

      {/* Full appointment list with check-in */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/20">
          <p className="text-sm font-semibold">Today's Appointments</p>
          <span className="flex items-center gap-1 text-xs text-green-400">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />Live
          </span>
        </div>
        {appts.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No appointments today.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/10">
              <tr>
                <th className="text-left px-5 py-3 font-medium text-xs text-muted-foreground uppercase tracking-wide">Time</th>
                <th className="text-left px-5 py-3 font-medium text-xs text-muted-foreground uppercase tracking-wide">Patient</th>
                <th className="text-left px-5 py-3 font-medium text-xs text-muted-foreground uppercase tracking-wide">Doctor</th>
                <th className="text-left px-5 py-3 font-medium text-xs text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {appts.map((a: any) => (
                <tr key={a.id} className="hover:bg-muted/20">
                  <td className="px-5 py-3 font-mono text-xs">{format(new Date(a.scheduled_at), 'h:mm a')}</td>
                  <td className="px-5 py-3 font-medium">{a.patient?.profile?.full_name ?? '—'}</td>
                  <td className="px-5 py-3 text-muted-foreground">Dr. {a.doctor?.profile?.full_name ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={cn('text-[10px] font-bold uppercase rounded-full px-2 py-0.5 border', APPT_STATUS[a.status] ?? 'bg-muted')}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {a.status === 'pending' && (
                      <Button size="sm" className="h-7 text-xs" onClick={() => checkIn(a.id)}>Check In</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button className="gap-2" onClick={() => router.push('/receptionist/patients')}>
          <UserPlus className="h-4 w-4" />Register Patient
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => router.push('/receptionist/billing')}>
          <Receipt className="h-4 w-4" />Billing ({stats.pendingBills} pending)
        </Button>
      </div>
    </div>
  )
}
