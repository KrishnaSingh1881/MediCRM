'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { CheckCircle } from 'lucide-react'
import { toast } from 'sonner'

import DataTable from '@/components/shared/DataTable'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  accepted:  'bg-blue-400/10 text-blue-400 border-blue-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  rejected:  'bg-destructive/10 text-destructive border-destructive/20',
}

export default function AdminReferralsPage() {
  const [rows, setRows]                 = useState<any[]>([])
  const [filtered, setFiltered]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('referrals')
      .select(`
        *,
        patient:patients(*, profile:profiles(*)),
        from_doctor:doctors!referring_doctor_id(*, profile:profiles(*)),
        to_doctor:doctors!referred_to_doctor_id(*, profile:profiles(*))
      `)
      .order('referred_at', { ascending: false })
    setRows(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    setFiltered(statusFilter === 'all' ? rows : rows.filter((r) => r.status === statusFilter))
  }, [rows, statusFilter])

  const markCompleted = async (id: string) => {
    const { error } = await supabase.from('referrals').update({ status: 'completed', resolved_at: new Date().toISOString() }).eq('id', id)
    if (error) { toast.error('Failed'); return }
    toast.success('Referral marked completed')
    load()
  }

  const columns: TableColumn<any>[] = [
    {
      key: 'referred_at',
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
      key: 'from_doctor',
      label: 'Referring Doctor',
      render: (_, row) => `Dr. ${row.from_doctor?.profile?.full_name ?? '—'}`,
    },
    {
      key: 'to_doctor',
      label: 'Referred To',
      render: (_, row) => `Dr. ${row.to_doctor?.profile?.full_name ?? '—'} (${row.to_doctor?.specialization ?? ''})`,
    },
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
      render: (v, row) => row.status === 'accepted' ? (
        <button onClick={() => markCompleted(v as string)}
          className="inline-flex items-center gap-1 text-xs text-green-500 hover:text-green-400">
          <CheckCircle className="h-3.5 w-3.5" />Mark Completed
        </button>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Referrals</h1>
          <p className="text-sm text-muted-foreground mt-1">{rows.length} total referrals</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DataTable columns={columns} data={filtered} isLoading={loading}
        searchPlaceholder="Search patient or doctor…" emptyMessage="No referrals." />
    </div>
  )
}
