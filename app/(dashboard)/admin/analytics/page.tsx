'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell, ReferenceLine,
} from 'recharts'
import { format, subMonths, startOfMonth, endOfMonth, subDays } from 'date-fns'
import { useRouter } from 'next/navigation'
import { CalendarPlus, Users } from 'lucide-react'
import { toast } from 'sonner'

import StatCard from '@/components/shared/StatCard'
import DataTable from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

// ─── Twilight Blossom palette ────────────────────────────────────────────────
const C = { peach: '#E09E80', rose: '#C76668', cream: '#c8ca9a', teal: '#64CCC5', purple: '#9B8EC4', navy: '#030029', blue: '#5B8DEF' }

const APPT_TYPES = ['consultation', 'follow_up', 'emergency', 'routine', 'other'] as const
const TYPE_COLORS: Record<string, string> = {
  consultation: C.peach, follow_up: C.teal, emergency: C.rose, routine: C.cream, other: C.purple,
}

const chartTooltipStyle = { backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }

// ─────────────────────────────────────────────────────────────────────────────

export default function AdminAnalyticsPage() {
  const router = useRouter()

  // State
  const [retentionRate, setRetentionRate]         = useState(0)
  const [followUpChart, setFollowUpChart]         = useState<any[]>([])
  const [churnRisk, setChurnRisk]                 = useState<any[]>([])
  const [engagementChart, setEngagementChart]     = useState<any[]>([])
  const [doctorPerf, setDoctorPerf]               = useState<any[]>([])
  const [revenueChart, setRevenueChart]           = useState<any[]>([])
  const [visitTrend, setVisitTrend]               = useState<any[]>([])
  const [loading, setLoading]                     = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([
        loadRetention(),
        loadFollowUpCompletion(),
        loadChurnRisk(),
        loadEngagement(),
        loadDoctorPerf(),
        loadRevenueForecast(),
        loadVisitTrend(),
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // 1. Patient Retention Rate: patients with ≥2 visits / total patients
  async function loadRetention() {
    const { data: allPatients } = await supabase.from('patients').select('id').eq('is_active', true)
    const { data: repeatPatients } = await supabase.rpc
      ? await supabase.from('appointments').select('patient_id').then(async ({ data }) => {
          const counts = (data ?? []).reduce((acc: Record<string, number>, a: any) => {
            acc[a.patient_id] = (acc[a.patient_id] ?? 0) + 1; return acc
          }, {})
          return { data: Object.values(counts).filter((v) => v >= 2) }
        })
      : { data: [] }
    const total  = (allPatients ?? []).length
    const rate   = total > 0 ? Math.round(((repeatPatients as any[]).length / total) * 100) : 0
    setRetentionRate(rate)
  }

  // 2. Follow-up Completion Rate by month (last 6)
  async function loadFollowUpCompletion() {
    const months = await Promise.all(
      Array.from({ length: 6 }, async (_, i) => {
        const m     = subMonths(new Date(), 5 - i)
        const start = startOfMonth(m).toISOString().slice(0, 10)
        const end   = endOfMonth(m).toISOString().slice(0, 10)
        const [totalRes, doneRes] = await Promise.all([
          supabase.from('follow_ups').select('id', { count: 'exact', head: true }).gte('scheduled_date', start).lte('scheduled_date', end),
          supabase.from('follow_ups').select('id', { count: 'exact', head: true }).gte('scheduled_date', start).lte('scheduled_date', end).eq('status', 'completed'),
        ])
        const total    = totalRes.count ?? 0
        const done     = doneRes.count ?? 0
        const rate     = total > 0 ? Math.round((done / total) * 100) : 0
        return { month: format(m, 'MMM yy'), total, completed: done, rate }
      })
    )
    setFollowUpChart(months)
  }

  // 3. Churn Risk: patients with no appointment in last 90 days
  async function loadChurnRisk() {
    const cutoff = subDays(new Date(), 90).toISOString()
    const { data: patients } = await supabase.from('patients')
      .select('id, profile:profiles(full_name, phone)')
      .eq('is_active', true)
    if (!patients) return
    const { data: recentAppts } = await supabase.from('appointments')
      .select('patient_id').gte('scheduled_at', cutoff).in('status', ['completed', 'confirmed'])
    const recentIds = new Set((recentAppts ?? []).map((a: any) => a.patient_id))
    const atRisk = (patients as any[]).filter((p) => !recentIds.has(p.id)).slice(0, 15)
    setChurnRisk(atRisk)
  }

  // 4. Patient Engagement Score per Doctor (avg interactions per patient)
  async function loadEngagement() {
    const { data: doctors } = await supabase.from('doctors').select('id, profile:profiles(full_name)')
    if (!doctors) return
    const scores = await Promise.all(
      (doctors as any[]).map(async (d) => {
        const { data: appts } = await supabase.from('appointments').select('patient_id').eq('doctor_id', d.id)
        const uniquePatients = [...new Set((appts ?? []).map((a: any) => a.patient_id))]
        const { count } = await supabase.from('interactions').select('id', { count: 'exact', head: true })
          .in('patient_id', uniquePatients.length > 0 ? uniquePatients : ['no-match'])
        const score = uniquePatients.length > 0 ? parseFloat(((count ?? 0) / uniquePatients.length).toFixed(1)) : 0
        return { doctor: `Dr. ${d.profile?.full_name?.split(' ').pop() ?? '—'}`, score, patients: uniquePatients.length }
      })
    )
    setEngagementChart(scores.sort((a, b) => b.score - a.score).slice(0, 8))
  }

  // 5. Doctor Performance Table
  async function loadDoctorPerf() {
    const { data: doctors } = await supabase.from('doctors').select('id, specialty, profile:profiles(full_name)')
    if (!doctors) return
    const rows = await Promise.all(
      (doctors as any[]).map(async (d) => {
        const [apptRes, fuRes, fbRes] = await Promise.all([
          supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('doctor_id', d.id),
          supabase.from('follow_ups').select('id', { count: 'exact', head: true }).eq('doctor_id', d.id).eq('status', 'completed'),
          supabase.from('appointments').select('id').eq('doctor_id', d.id).then(async ({ data: appts }) => {
            const ids = (appts ?? []).map((a: any) => a.id)
            if (!ids.length) return { data: [] }
            return supabase.from('feedback').select('rating').in('appointment_id', ids)
          }),
        ])
        const ratings = ((fbRes as any).data ?? []).map((f: any) => f.rating)
        const avg     = ratings.length ? parseFloat((ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length).toFixed(1)) : null
        return {
          id:          d.id,
          name:        `Dr. ${d.profile?.full_name ?? '—'}`,
          specialty:   d.specialty ?? '—',
          total_appts: apptRes.count ?? 0,
          completed_fu: fuRes.count ?? 0,
          avg_rating:   avg,
        }
      })
    )
    setDoctorPerf(rows)
  }

  // 6. Revenue Forecast: 6 months actual + 3 months projected (simple linear)
  async function loadRevenueForecast() {
    const actual = await Promise.all(
      Array.from({ length: 6 }, async (_, i) => {
        const m     = subMonths(new Date(), 5 - i)
        const start = startOfMonth(m).toISOString()
        const end   = endOfMonth(m).toISOString()
        const { data } = await supabase.from('bills').select('paid_amount').eq('status', 'paid')
          .gte('updated_at', start).lte('updated_at', end)
        return { month: format(m, 'MMM yy'), actual: (data ?? []).reduce((s: number, b: any) => s + b.paid_amount, 0), projected: undefined }
      })
    )
    // Linear regression projection
    const vals    = actual.map((d) => d.actual)
    const avgGrow = vals.length > 1 ? (vals[vals.length - 1] - vals[0]) / (vals.length - 1) : 0
    const last    = vals[vals.length - 1] ?? 0
    const forecast = Array.from({ length: 3 }, (_, i) => ({
      month:     format(subMonths(new Date(), -(i + 1)), 'MMM yy'),
      actual:    undefined,
      projected: Math.max(0, Math.round(last + avgGrow * (i + 1))),
    }))
    setRevenueChart([...actual, ...forecast])
  }

  // 7. Visit Trend stacked BarChart by appointment type (last 6 months)
  async function loadVisitTrend() {
    const months = await Promise.all(
      Array.from({ length: 6 }, async (_, i) => {
        const m     = subMonths(new Date(), 5 - i)
        const start = startOfMonth(m).toISOString()
        const end   = endOfMonth(m).toISOString()
        const { data } = await supabase.from('appointments').select('type')
          .gte('scheduled_at', start).lte('scheduled_at', end)
        const counts: Record<string, number> = {}
        ;(data ?? []).forEach((a: any) => { counts[a.type ?? 'other'] = (counts[a.type ?? 'other'] ?? 0) + 1 })
        return { month: format(m, 'MMM yy'), ...counts }
      })
    )
    setVisitTrend(months)
  }

  // Doctor Performance columns
  const doctorColumns: TableColumn<any>[] = [
    { key: 'name',        label: 'Doctor',      sortable: true },
    { key: 'specialty',   label: 'Specialty',   sortable: true },
    { key: 'total_appts', label: 'Appointments',sortable: true },
    { key: 'completed_fu',label: 'Follow-ups',  sortable: true },
    {
      key: 'avg_rating',
      label: 'Rating',
      sortable: true,
      render: (v) => v !== null ? `${v} ⭐` : <span className="text-muted-foreground text-xs">—</span>,
    },
  ]

  // Churn risk columns
  const churnColumns: TableColumn<any>[] = [
    { key: 'profile', label: 'Patient', render: (_, row) => <span className="font-medium">{row.profile?.full_name ?? '—'}</span> },
    { key: 'profile', label: 'Phone',   render: (_, row) => <span className="text-sm text-muted-foreground">{row.profile?.phone ?? '—'}</span> },
    {
      key: 'id', label: 'Action',
      render: (v) => (
        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => router.push(`/admin/patients/${v}`)}>
          <CalendarPlus className="h-3 w-3" />Book Appointment
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Healthcare intelligence & performance metrics</p>
      </div>

      {/* Retention rate */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Patient Retention Rate" value={`${retentionRate}%`}
          sub="Patients with 2+ visits" accentColor="text-primary" loading={loading} trend={retentionRate > 50 ? 'up' : 'flat'} />
        <StatCard label="Follow-up Completion" value={followUpChart.length ? `${followUpChart.at(-1)?.rate ?? 0}%` : '—'}
          sub="Last month" accentColor="text-[#E09E80]" loading={loading} />
        <StatCard label="Churn Risk Patients" value={churnRisk.length}
          sub="90+ days no visit" accentColor="text-destructive" loading={loading} />
        <StatCard label="Avg Doctor Rating" value={
          doctorPerf.length
            ? `${(doctorPerf.reduce((s, d) => s + (d.avg_rating ?? 0), 0) / doctorPerf.filter((d) => d.avg_rating).length || 0).toFixed(1)} ⭐`
            : '—'
        } accentColor="text-amber-400" loading={loading} />
      </div>

      {/* Follow-up Completion BarChart */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-4">Follow-up Completion Rate — Last 6 Months</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={followUpChart} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip contentStyle={chartTooltipStyle} formatter={(v: number) => [`${v}%`, 'Completion Rate']} />
            <Bar dataKey="rate" fill={C.teal} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Churn Risk List */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Churn Risk Patients</h2>
          <span className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-full px-2 py-0.5">
            {churnRisk.length} at risk
          </span>
        </div>
        <DataTable
          columns={churnColumns}
          data={churnRisk}
          isLoading={loading}
          searchPlaceholder="Search patient…"
          emptyMessage="No churn risk patients — great retention!"
        />
      </div>

      {/* Patient Engagement per Doctor — horizontal BarChart */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-4">Patient Engagement Score per Doctor</p>
        <ResponsiveContainer width="100%" height={engagementChart.length * 42 + 20}>
          <BarChart data={engagementChart} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis type="category" dataKey="doctor" width={90} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip contentStyle={chartTooltipStyle} formatter={(v: number) => [v, 'Avg Interactions / Patient']} />
            <Bar dataKey="score" radius={[0, 4, 4, 0]}>
              {engagementChart.map((_, i) => <Cell key={i} fill={i === 0 ? C.peach : 'hsl(var(--muted))'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Doctor Performance Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Doctor Performance</h2>
        <DataTable
          columns={doctorColumns}
          data={doctorPerf}
          isLoading={loading}
          searchPlaceholder="Search doctor or specialty…"
          emptyMessage="No doctor data."
        />
      </div>

      {/* Revenue Forecast LineChart */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-1">Revenue Forecast</p>
        <p className="text-xs text-muted-foreground mb-4">6 months actual + 3 months projected (linear)</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={revenueChart} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip contentStyle={chartTooltipStyle} formatter={(v: number | undefined) => v !== undefined ? [`₹${(v ?? 0).toLocaleString('en-IN')}`, ''] : ['-', '']} />
            <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            {/* Solid actual line */}
            <Line type="monotone" dataKey="actual"    name="Actual Revenue"    stroke={C.rose}  strokeWidth={2.5} dot={{ r: 3, fill: C.rose }}  connectNulls={false} />
            {/* Dashed peach projection line */}
            <Line type="monotone" dataKey="projected" name="Projected Revenue" stroke={C.peach} strokeWidth={2}   strokeDasharray="6 3" dot={{ r: 3, fill: C.peach }} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Visit Trend stacked BarChart by type */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-4">Visit Trend by Appointment Type — Last 6 Months</p>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={visitTrend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip contentStyle={chartTooltipStyle} />
            <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            {APPT_TYPES.map((type) => (
              <Bar key={type} dataKey={type} stackId="type" fill={TYPE_COLORS[type]} radius={type === 'other' ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
