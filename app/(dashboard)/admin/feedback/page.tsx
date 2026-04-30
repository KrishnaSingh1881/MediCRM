'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import { Star, CheckCircle } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { toast } from 'sonner'

import DataTable from '@/components/shared/DataTable'
import StarRating from '@/components/modules/feedback/StarRating'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const COMPLAINT_STYLE: Record<string, string> = {
  none:     '',
  open:     'bg-destructive/5',
  resolved: '',
}
const COMPLAINT_BADGE: Record<string, string> = {
  none:     '',
  open:     'bg-destructive/10 text-destructive border-destructive/20',
  resolved: 'bg-green-400/10 text-green-400 border-green-400/20',
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminFeedbackPage() {
  const [feedbacks, setFeedbacks]           = useState<any[]>([])
  const [filtered, setFiltered]             = useState<any[]>([])
  const [loading, setLoading]               = useState(true)
  const [complaintFilter, setComplaintFilter] = useState('all')
  const [chartData, setChartData]           = useState<{ month: string; avg: number }[]>([])
  const [avgRating, setAvgRating]           = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('feedback')
      .select(`
        id, rating, comment, complaint, complaint_status, created_at,
        patient:patients(*, profile:profiles(full_name)),
        appointment:appointments(scheduled_at, doctor:doctors(*, profile:profiles(full_name)))
      `)
      .order('created_at', { ascending: false })
    setFeedbacks(data ?? [])
    buildChart(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let result = feedbacks
    if (complaintFilter === 'open')     result = result.filter((f) => f.complaint_status === 'open')
    if (complaintFilter === 'resolved') result = result.filter((f) => f.complaint_status === 'resolved')
    if (complaintFilter === 'none')     result = result.filter((f) => f.complaint_status === 'none')
    setFiltered(result)
  }, [feedbacks, complaintFilter])

  function buildChart(data: any[]) {
    const months: { month: string; avg: number }[] = []
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const start = startOfMonth(subMonths(now, i))
      const end   = endOfMonth(subMonths(now, i))
      const inMonth = data.filter((f) => {
        const d = new Date(f.created_at)
        return d >= start && d <= end
      })
      months.push({
        month: format(start, 'MMM yy'),
        avg:   inMonth.length ? parseFloat((inMonth.reduce((s, f) => s + f.rating, 0) / inMonth.length).toFixed(2)) : 0,
      })
    }
    setChartData(months)
    const allRatings = data.map((f) => f.rating)
    setAvgRating(allRatings.length ? parseFloat((allRatings.reduce((a, b) => a + b, 0) / allRatings.length).toFixed(1)) : 0)
  }

  const resolveComplaint = async (id: string) => {
    const { error } = await supabase.from('feedback').update({ complaint_status: 'resolved' }).eq('id', id)
    if (error) { toast.error('Failed'); return }
    toast.success('Complaint resolved')
    load()
  }

  const columns: TableColumn<any>[] = [
    {
      key: 'created_at',
      label: 'Date',
      sortable: true,
      render: (v) => format(new Date(v as string), 'dd MMM yyyy'),
    },
    {
      key: 'patient',
      label: 'Patient',
      render: (_, row) => <span className="font-medium">{row.patient?.profile?.full_name ?? '—'}</span>,
    },
    {
      key: 'appointment',
      label: 'Doctor',
      render: (_, row) => `Dr. ${row.appointment?.doctor?.profile?.full_name ?? '—'}`,
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (v) => <StarRating value={v as number} readonly size="sm" />,
    },
    {
      key: 'comment',
      label: 'Comment',
      render: (v) => v ? <span className="text-sm text-muted-foreground line-clamp-2">{String(v)}</span> : null,
    },
    {
      key: 'complaint_status',
      label: 'Complaint',
      sortable: true,
      render: (v) => v === 'none' ? null : (
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border capitalize', COMPLAINT_BADGE[v as string])}>
          {String(v)}
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (v, row) => row.complaint_status === 'open' ? (
        <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-green-500 hover:text-green-400"
          onClick={() => resolveComplaint(v as string)}>
          <CheckCircle className="h-3.5 w-3.5" />Resolve
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Feedback & Complaints</h1>

      {/* KPI stat */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-border p-5 space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Avg. Satisfaction</p>
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <span className="text-3xl font-bold">{avgRating}</span>
            <span className="text-sm text-muted-foreground">/ 5</span>
          </div>
          <StarRating value={Math.round(avgRating)} readonly size="sm" />
        </div>
        <div className="rounded-xl border border-border p-5 space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Reviews</p>
          <span className="text-3xl font-bold">{feedbacks.length}</span>
        </div>
        <div className="rounded-xl border border-border p-5 space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Open Complaints</p>
          <span className="text-3xl font-bold text-destructive">
            {feedbacks.filter((f) => f.complaint_status === 'open').length}
          </span>
        </div>
      </div>

      {/* Line chart — avg rating per month */}
      <div className="rounded-xl border border-border p-5">
        <p className="text-sm font-semibold mb-4">Average Rating — Last 12 Months</p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => [`${v} ⭐`, 'Avg Rating']}
            />
            <ReferenceLine y={4} stroke="hsl(var(--primary))" strokeDasharray="4 4" strokeOpacity={0.4} />
            <Line type="monotone" dataKey="avg" stroke="#E09E80" strokeWidth={2.5} dot={{ r: 3, fill: '#E09E80' }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select value={complaintFilter} onValueChange={setComplaintFilter}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue placeholder="Complaint status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Feedback</SelectItem>
            <SelectItem value="open">Open Complaints</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="none">No Complaint</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search patient or doctor…"
        emptyMessage="No feedback yet."
        rowClassName={(row) => COMPLAINT_STYLE[row.complaint_status] ?? ''}
      />
    </div>
  )
}
