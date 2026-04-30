'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Users, CalendarCheck, IndianRupee, AlertTriangle } from 'lucide-react'

import StatCard from '@/components/shared/StatCard'
import { supabase } from '@/lib/supabase/client'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { cn } from '@/lib/utils'

// ─── Twilight Blossom chart palette ──────────────────────────────────────────
const C = { peach: '#E09E80', rose: '#C76668', cream: '#c8ca9a', navy: '#030029', teal: '#64CCC5', purple: '#9B8EC4' }

// ─────────────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [stats, setStats]           = useState({ patients: 0, todayAppts: 0, revenue: 0, complaints: 0 })
  const [visitBar, setVisitBar]     = useState<any[]>([])
  const [revenueChart, setRevChart] = useState<any[]>([])
  const [pieData, setPieData]       = useState<any[]>([])
  const [interactions, setInteractions] = useState<any[]>([])
  const [loading, setLoading]       = useState(true)

  const loadAppts = useCallback(async (): Promise<any[]> => {
    const today = format(new Date(), 'yyyy-MM-dd')
    const { data } = await supabase
      .from('appointments')
      .select('id, status, scheduled_at, reason, patient:patients(profile:profiles(full_name))')
      .gte('scheduled_at', `${today}T00:00:00`)
      .lte('scheduled_at', `${today}T23:59:59`)
      .order('scheduled_at')
    return data ?? []
  }, [])

  const { data: todayAppts, reload: reloadAppts } = useRealtimeTable({
    table:    'appointments',
    filter:   `scheduled_at=gte.${format(new Date(), 'yyyy-MM-dd')}T00:00:00`,
    onLoad:   loadAppts,
    onChange: () => reloadAppts(),
  })

  const loadAll = useCallback(async () => {
    setLoading(true)
    const today       = format(new Date(), 'yyyy-MM-dd')
    const monthStart  = startOfMonth(new Date()).toISOString()
    const monthEnd    = endOfMonth(new Date()).toISOString()
    const chart12Start = startOfMonth(subMonths(new Date(), 11)).toISOString()
    const chart6Start  = startOfMonth(subMonths(new Date(), 5)).toISOString()

    const [patientsRes, apptsTodayRes, revenueRes, complaintsRes, interactionsRes, feedbackRes, appts12Res, rev6Res] =
      await Promise.all([
        supabase.from('patients').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('appointments').select('id', { count: 'exact', head: true })
          .gte('scheduled_at', `${today}T00:00:00`).lte('scheduled_at', `${today}T23:59:59`),
        supabase.from('bills').select('paid_amount').eq('status', 'paid')
          .gte('created_at', monthStart).lte('created_at', monthEnd),
        supabase.from('feedback').select('id', { count: 'exact', head: true }).eq('complaint_status', 'open'),
        supabase.from('interactions').select('id, type, title, description, created_at, patient:patients(profile:profiles(full_name))')
          .order('created_at', { ascending: false }).limit(8),
        supabase.from('feedback').select('rating'),
        // Single bulk fetch — replaces 12 individual monthly queries
        supabase.from('appointments').select('scheduled_at').gte('scheduled_at', chart12Start),
        // Single bulk fetch — replaces 6 individual monthly queries
        supabase.from('bills').select('paid_amount, created_at').eq('status', 'paid').gte('created_at', chart6Start),
      ])

    const revenue = (revenueRes.data ?? []).reduce((s: number, b: any) => s + (b.paid_amount ?? 0), 0)
    setStats({
      patients:   patientsRes.count ?? 0,
      todayAppts: apptsTodayRes.count ?? 0,
      revenue,
      complaints: complaintsRes.count ?? 0,
    })

    // ── 12-month bar chart: group in JS, zero DB round-trips ─────────────────
    const months = Array.from({ length: 12 }, (_, i) => {
      const m   = subMonths(new Date(), 11 - i)
      const yy  = format(m, 'yyyy-MM')
      return {
        month:  format(m, 'MMM'),
        visits: (appts12Res.data ?? []).filter((a: any) => a.scheduled_at?.startsWith(yy)).length,
      }
    })
    setVisitBar(months)

    // ── 6-month revenue line: group in JS ────────────────────────────────────
    const revMonths = Array.from({ length: 6 }, (_, i) => {
      const m   = subMonths(new Date(), 5 - i)
      const yy  = format(m, 'yyyy-MM')
      return {
        month:   format(m, 'MMM yy'),
        revenue: (rev6Res.data ?? [])
          .filter((b: any) => b.created_at?.startsWith(yy))
          .reduce((s: number, b: any) => s + (b.paid_amount ?? 0), 0),
      }
    })
    setRevChart(revMonths)

    // Satisfaction donut
    const ratings = (feedbackRes.data ?? []).map((f: any) => f.rating)
    const buckets = [
      { name: 'Excellent (5)', value: ratings.filter((r: number) => r === 5).length, color: C.teal },
      { name: 'Good (4)',      value: ratings.filter((r: number) => r === 4).length, color: C.peach },
      { name: 'Fair (3)',      value: ratings.filter((r: number) => r === 3).length, color: C.cream },
      { name: 'Poor (1-2)',   value: ratings.filter((r: number) => r <= 2).length,   color: C.rose },
    ]
    setPieData(buckets)
    setInteractions((interactionsRes.data ?? []) as any[])
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const STAT_BADGE = 'rounded-full px-2 py-0.5 text-[10px] font-medium uppercase border'
  const APPT_STATUS: Record<string, string> = {
    confirmed: 'bg-green-400/10 text-green-400 border-green-400/20',
    pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
    cancelled: 'bg-muted text-muted-foreground border-border',
    completed: 'bg-primary/10 text-primary border-primary/20',
  }
  const INTERACTION_DOT: Record<string, string> = {
    appointment: 'bg-primary', prescription: 'bg-[#E09E80]', billing: 'bg-green-400',
    reminder: 'bg-cyan-400', referral: 'bg-purple-400', feedback: 'bg-rose-400',
  }

  const chartTooltipStyle = { backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">{format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
      </div>

      {/* ── 4 StatCards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Patients"      value={stats.patients}                    icon={Users}         accentColor="text-primary"      loading={loading} />
        <StatCard label="Today's Appointments" value={stats.todayAppts}                  icon={CalendarCheck} accentColor="text-[#E09E80]"     loading={loading} />
        <StatCard label="Revenue This Month"   value={`₹${(stats.revenue/1000).toFixed(1)}k`} icon={IndianRupee}   accentColor="text-green-400"    loading={loading} sub={`₹${stats.revenue.toLocaleString('en-IN')}`} />
        <StatCard label="Open Complaints"      value={stats.complaints}                  icon={AlertTriangle} accentColor="text-destructive"   loading={loading} />
      </div>

      {/* ── 3 Charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Visit BarChart */}
        <div className="lg:col-span-2 rounded-xl border border-border p-5">
          <p className="text-sm font-semibold mb-4">Patient Visits — Last 12 Months</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={visitBar} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="visits" fill={C.peach} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Satisfaction Donut */}
        <div className="rounded-xl border border-border p-5 flex flex-col">
          <p className="text-sm font-semibold mb-2">Satisfaction Distribution</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Revenue LineChart */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-4">Revenue — Last 6 Months</p>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={revenueChart} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip contentStyle={chartTooltipStyle} formatter={(v: number) => [`₹${v.toLocaleString('en-IN')}`, 'Revenue']} />
            <Line type="monotone" dataKey="revenue" stroke={C.rose} strokeWidth={2.5} dot={{ r: 3, fill: C.rose }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ── Today's Appointments + Recent Interactions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Today's Appointments — Realtime */}
        <div className="rounded-xl border border-border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Today's Appointments</p>
            <span className="flex items-center gap-1 text-xs text-green-400"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />Live</span>
          </div>
          {todayAppts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No appointments today.</p>
          ) : (
            <div className="space-y-2">
              {todayAppts.slice(0, 8).map((a: any) => (
                <div key={a.id} className="flex items-center justify-between gap-2 py-2 border-b border-border last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{a.patient?.profile?.full_name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(a.scheduled_at), 'h:mm a')}</p>
                  </div>
                  <span className={cn(STAT_BADGE, APPT_STATUS[a.status] ?? 'bg-muted')}>{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Interactions feed */}
        <div className="rounded-xl border border-border p-5 space-y-3">
          <p className="text-sm font-semibold">Recent Interactions</p>
          {interactions.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No interactions yet.</p>
          ) : (
            <div className="space-y-3">
              {interactions.map((i: any) => (
                <div key={i.id} className="flex items-start gap-3">
                  <div className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', INTERACTION_DOT[i.type] ?? 'bg-muted')} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug truncate">{i.title}</p>
                    <p className="text-xs text-muted-foreground">{i.patient?.profile?.full_name ?? 'System'} · {format(new Date(i.created_at), 'dd MMM, h:mm a')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
