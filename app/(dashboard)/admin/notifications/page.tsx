'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import type { DateRange } from 'react-day-picker'

import DataTable from '@/components/shared/DataTable'
import DateRangePicker from '@/components/shared/DateRangePicker'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const CHANNEL_STYLE: Record<string, string> = {
  email:  'bg-blue-400/10 text-blue-400 border-blue-400/20',
  sms:    'bg-purple-400/10 text-purple-400 border-purple-400/20',
  in_app: 'bg-primary/10 text-primary border-primary/20',
}
const STATUS_STYLE: Record<string, string> = {
  sent:    'bg-green-400/10 text-green-400 border-green-400/20',
  failed:  'bg-destructive/10 text-destructive border-destructive/20',
  pending: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
}

const COLUMNS: TableColumn<any>[] = [
  {
    key: 'sent_at',
    label: 'Sent At',
    sortable: true,
    render: (v) => v ? format(new Date(v as string), 'dd MMM yyyy, h:mm a') : '—',
  },
  {
    key: 'patient',
    label: 'Patient',
    render: (_, row) => row.patient?.profile?.full_name ?? '—',
  },
  {
    key: 'type',
    label: 'Type',
    sortable: true,
    render: (v) => <span className="text-sm capitalize">{String(v).replace(/_/g, ' ')}</span>,
  },
  {
    key: 'channel',
    label: 'Channel',
    sortable: true,
    render: (v) => (
      <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border uppercase', CHANNEL_STYLE[v as string])}>
        {String(v)}
      </span>
    ),
  },
  {
    key: 'subject',
    label: 'Subject',
    render: (v) => <span className="text-sm text-muted-foreground truncate max-w-48 block">{String(v)}</span>,
  },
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
]

export default function AdminNotificationsPage() {
  const [rows, setRows]                 = useState<any[]>([])
  const [filtered, setFiltered]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [channelFilter, setChannelFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateRange, setDateRange]       = useState<DateRange | undefined>()

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('notifications')
      .select('*, patient:patients(*, profile:profiles(full_name))')
      .order('created_at', { ascending: false })
      .limit(500)
    setRows(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let result = rows
    if (channelFilter !== 'all') result = result.filter((r) => r.channel === channelFilter)
    if (statusFilter  !== 'all') result = result.filter((r) => r.status  === statusFilter)
    if (dateRange?.from) {
      result = result.filter((r) => {
        const d = r.sent_at ? new Date(r.sent_at) : new Date(r.created_at)
        return d >= dateRange.from! && (!dateRange.to || d <= dateRange.to!)
      })
    }
    setFiltered(result)
  }, [rows, channelFilter, statusFilter, dateRange])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Notification Logs</h1>
        <p className="text-sm text-muted-foreground mt-1">{rows.length} total notifications</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={channelFilter} onValueChange={setChannelFilter}>
          <SelectTrigger className="h-8 w-32 text-xs"><SelectValue placeholder="Channel" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Channels</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="sms">SMS</SelectItem>
            <SelectItem value="in_app">In-App</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-32 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker value={dateRange} onChange={setDateRange} placeholder="Filter by date" />
      </div>

      <DataTable
        columns={COLUMNS}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search patient or subject…"
        emptyMessage="No notifications found."
      />
    </div>
  )
}
