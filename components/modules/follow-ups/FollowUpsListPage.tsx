'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, isAfter } from 'date-fns'
import { Plus, CheckCircle, XCircle } from 'lucide-react'
import type { DateRange } from 'react-day-picker'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import DataTable from '@/components/shared/DataTable'
import DateRangePicker from '@/components/shared/DateRangePicker'
import CreateFollowUpModal from '@/components/modules/follow-ups/CreateFollowUpModal'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { TableColumn } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  missed:    'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared list page (used by both doctor and admin)
// ─────────────────────────────────────────────────────────────────────────────

interface FollowUpsListPageProps {
  /** If provided, only show this doctor's follow-ups */
  doctorId?: string
  /** Admin view shows extra doctor column and can filter by doctor */
  isAdmin?: boolean
}

export default function FollowUpsListPage({ doctorId, isAdmin = false }: FollowUpsListPageProps) {
  const { profile } = useUser()
  const [rows, setRows]                   = useState<any[]>([])
  const [filtered, setFiltered]           = useState<any[]>([])
  const [loading, setLoading]             = useState(true)
  const [statusFilter, setStatusFilter]   = useState('all')
  const [dateRange, setDateRange]         = useState<DateRange | undefined>()
  const [doctorFilter, setDoctorFilter]   = useState('all')
  const [doctors, setDoctors]             = useState<any[]>([])
  const [createOpen, setCreateOpen]       = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('follow_ups')
      .select('*, patient:patients(*, profile:profiles(*)), doctor:doctors(*, profile:profiles(*))')
      .order('scheduled_date', { ascending: true })

    if (doctorId) q = q.eq('doctor_id', doctorId)

    const { data } = await q
    setRows(data ?? [])
    setLoading(false)
  }, [doctorId])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (isAdmin) {
      supabase.from('doctors').select('id, profiles(full_name)').then(({ data }) => setDoctors(data ?? []))
    }
  }, [isAdmin])

  // Apply filters
  useEffect(() => {
    let result = rows
    if (statusFilter !== 'all') result = result.filter((r) => r.status === statusFilter)
    if (doctorFilter !== 'all') result = result.filter((r) => r.doctor_id === doctorFilter)
    if (dateRange?.from) {
      result = result.filter((r) => {
        const d = new Date(r.scheduled_date)
        return d >= dateRange.from! && (!dateRange.to || d <= dateRange.to!)
      })
    }
    setFiltered(result)
  }, [rows, statusFilter, doctorFilter, dateRange])

  const updateStatus = async (id: string, status: 'completed' | 'missed') => {
    const { error } = await supabase.from('follow_ups').update({ status }).eq('id', id)
    if (error) { toast.error('Failed to update status'); return }
    toast.success(`Marked as ${status}`)
    load()
  }

  const columns: TableColumn<any>[] = [
    {
      key: 'scheduled_date',
      label: 'Date',
      sortable: true,
      render: (v, row) => (
        <span className={cn(row.status === 'missed' ? 'text-destructive font-medium' : '')}>
          {format(new Date(v as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'patient',
      label: 'Patient',
      render: (_, row) => <span className="font-medium">{row.patient?.profile?.full_name ?? '—'}</span>,
    },
    ...(isAdmin ? [{
      key: 'doctor',
      label: 'Doctor',
      render: (_: any, row: any) => `Dr. ${row.doctor?.profile?.full_name ?? '—'}`,
    }] : []),
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => (
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border capitalize', STATUS_STYLE[v as string])}>
          {String(v)}
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (v, row) => row.status === 'pending' ? (
        <div className="flex items-center gap-1.5">
          <button onClick={() => updateStatus(v as string, 'completed')}
            className="inline-flex items-center gap-1 text-xs text-green-500 hover:text-green-400">
            <CheckCircle className="h-3.5 w-3.5" />Complete
          </button>
          <span className="text-border">|</span>
          <button onClick={() => updateStatus(v as string, 'missed')}
            className="inline-flex items-center gap-1 text-xs text-destructive hover:text-destructive/80">
            <XCircle className="h-3.5 w-3.5" />Missed
          </button>
        </div>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Follow-ups</h1>
          <p className="text-sm text-muted-foreground mt-1">{rows.length} total follow-ups</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />Create Follow-up
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="missed">Missed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker value={dateRange} onChange={setDateRange} placeholder="Filter by date" />
        {isAdmin && doctors.length > 0 && (
          <Select value={doctorFilter} onValueChange={setDoctorFilter}>
            <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Filter doctor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Doctors</SelectItem>
              {doctors.map((d: any) => (
                <SelectItem key={d.id} value={d.id}>Dr. {d.profiles?.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search patient or reason…"
        emptyMessage="No follow-ups found."
        rowClassName={(row) => row.status === 'missed' ? 'bg-destructive/5' : ''}
      />

      <CreateFollowUpModal open={createOpen} onOpenChange={setCreateOpen} onSuccess={load} />
    </div>
  )
}
