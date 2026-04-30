'use client'

import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { CalendarDays, Clock, User, AlertCircle, Star } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import DataTable from '@/components/shared/DataTable'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
  confirmed: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  completed: 'bg-green-500/10 text-green-400 border-green-500/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  no_show:   'bg-red-500/10 text-red-400 border-red-500/20',
}

const PRIORITY_STYLE: Record<string, string> = {
  normal:   'bg-muted text-muted-foreground border-border',
  urgent:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
  critical: 'bg-red-500/10 text-red-400 border-red-500/20',
}

const TYPE_LABEL: Record<string, string> = {
  scheduled: 'Scheduled',
  walk_in:   'Walk-in',
  emergency: 'Emergency',
  follow_up: 'Follow-up',
}

const COLUMNS: TableColumn<any>[] = [
  {
    key: 'scheduled_at',
    label: 'Date & Time',
    sortable: true,
    render: (v) => (
      <div className="space-y-0.5">
        <div className="font-medium text-sm">{format(new Date(v as string), 'dd MMM yyyy')}</div>
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {format(new Date(v as string), 'hh:mm a')}
        </div>
      </div>
    ),
  },
  {
    key: 'doctor_name',
    label: 'Doctor',
    sortable: true,
    render: (v) => (
      <div className="flex items-center gap-2">
        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="h-3.5 w-3.5 text-primary" />
        </div>
        <span className="text-sm">{String(v ?? '—')}</span>
      </div>
    ),
  },
  {
    key: 'type',
    label: 'Type',
    render: (v) => (
      <span className="text-sm text-muted-foreground capitalize">{TYPE_LABEL[v as string] ?? String(v)}</span>
    ),
  },
  {
    key: 'reason',
    label: 'Reason',
    render: (v) => (
      <span className="text-sm text-muted-foreground line-clamp-1 max-w-[200px]">{String(v ?? '—')}</span>
    ),
  },
  {
    key: 'priority',
    label: 'Priority',
    render: (v) => v === 'normal' ? null : (
      <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium border capitalize', PRIORITY_STYLE[v as string])}>
        <AlertCircle className="h-3 w-3" />{String(v)}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (v) => (
      <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border capitalize', STATUS_STYLE[v as string])}>
        {String(v).replace('_', ' ')}
      </span>
    ),
  },
  {
    key: 'id',
    label: '',
    render: (_, row) => {
      if (row.status !== 'completed') return null
      return (
        <Button asChild size="sm" variant="ghost" className="text-xs h-8 gap-1.5 text-primary hover:text-primary hover:bg-primary/10">
          <Link href={`/feedback/${row.id}`}>
            <Star className="h-3 w-3" /> Rate Visit
          </Link>
        </Button>
      )
    }
  }
]

export default function PatientAppointmentsPage() {
  const { profile } = useUser()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    async function load() {
      setLoading(true)

      const { data: patient } = await supabase
        .from('patients')
        .select('id')
        .eq('profile_id', profile!.id)
        .single()

      if (!patient) { setLoading(false); return }

      const { data } = await supabase
        .from('appointments')
        .select(`
          id, scheduled_at, end_at, type, status, priority, reason,
          doctors ( profiles ( full_name ) )
        `)
        .eq('patient_id', patient.id)
        .order('scheduled_at', { ascending: false })

      const rows = (data ?? []).map((a: any) => ({
        ...a,
        doctor_name: a.doctors?.profiles?.full_name ?? '—',
      }))

      setRows(rows)
      setLoading(false)
    }
    load()
  }, [profile?.id])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <CalendarDays className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">My Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{rows.length} appointment(s) on record</p>
        </div>
      </div>
      <DataTable
        columns={COLUMNS}
        data={rows}
        isLoading={loading}
        searchPlaceholder="Search by doctor or reason…"
        emptyMessage="No appointments on record."
      />
    </div>
  )
}
