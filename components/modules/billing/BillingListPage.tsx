'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, isPast } from 'date-fns'
import { Plus } from 'lucide-react'
import type { DateRange } from 'react-day-picker'

import DataTable from '@/components/shared/DataTable'
import DateRangePicker from '@/components/shared/DateRangePicker'
import CreateBillModal from '@/components/modules/billing/CreateBillModal'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import type { TableColumn } from '@/types'

// ─── Status badge styles ─────────────────────────────────────────────────────
const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  partial:   'bg-blue-400/10 text-blue-400 border-blue-400/20',
  paid:      'bg-green-400/10 text-green-400 border-green-400/20',
  overdue:   'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

// ─── Shared billing list page ─────────────────────────────────────────────────

interface BillingListPageProps {
  /** 'admin' | 'receptionist' — controls Create Bill button visibility */
  role?: 'admin' | 'receptionist'
  /** Base path for row detail links, e.g. '/admin/billing' or '/receptionist/billing' */
  basePath: string
}

export default function BillingListPage({ role = 'admin', basePath }: BillingListPageProps) {
  const router = useRouter()
  const [bills, setBills]                 = useState<any[]>([])
  const [filtered, setFiltered]           = useState<any[]>([])
  const [loading, setLoading]             = useState(true)
  const [statusFilter, setStatusFilter]   = useState('all')
  const [dateRange, setDateRange]         = useState<DateRange | undefined>()
  const [createOpen, setCreateOpen]       = useState(false)

  // KPI aggregates
  const totalRevenue  = bills.filter((b) => b.status === 'paid').reduce((s, b) => s + b.paid_amount, 0)
  const totalPending  = bills.filter((b) => b.status === 'pending').reduce((s, b) => s + (b.total_amount - b.paid_amount), 0)
  const totalOverdue  = bills.filter((b) => b.status === 'overdue' || (b.status !== 'paid' && b.due_date && isPast(new Date(b.due_date)))).reduce((s, b) => s + (b.total_amount - b.paid_amount), 0)
  const today         = format(new Date(), 'yyyy-MM-dd')
  const paidToday     = bills.filter((b) => b.status === 'paid' && b.updated_at?.startsWith(today)).reduce((s, b) => s + b.paid_amount, 0)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('bills')
      .select('*, patient:patients(*, profile:profiles(full_name, phone))')
      .order('created_at', { ascending: false })
    setBills(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    let result = bills
    if (statusFilter !== 'all') result = result.filter((b) => b.status === statusFilter)
    if (dateRange?.from) {
      result = result.filter((b) => {
        const d = new Date(b.created_at)
        return d >= dateRange.from! && (!dateRange.to || d <= dateRange.to!)
      })
    }
    setFiltered(result)
  }, [bills, statusFilter, dateRange])

  const columns: TableColumn<any>[] = [
    {
      key: 'invoice_number',
      label: 'Invoice',
      render: (v) => <span className="font-mono text-xs font-medium">{String(v)}</span>,
    },
    {
      key: 'patient',
      label: 'Patient',
      render: (_, row) => <span className="font-medium">{row.patient?.profile?.full_name ?? '—'}</span>,
    },
    {
      key: 'total_amount',
      label: 'Total',
      sortable: true,
      render: (v) => `₹${Number(v).toLocaleString('en-IN')}`,
    },
    {
      key: 'paid_amount',
      label: 'Paid',
      sortable: true,
      render: (v) => `₹${Number(v).toLocaleString('en-IN')}`,
    },
    {
      key: 'due_date',
      label: 'Due',
      sortable: true,
      render: (v, row) => (
        <span className={cn(row.status !== 'paid' && v && isPast(new Date(v as string)) ? 'text-destructive font-medium' : '')}>
          {v ? format(new Date(v as string), 'dd MMM yyyy') : '—'}
        </span>
      ),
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
    {
      key: 'id',
      label: '',
      render: (v) => (
        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => router.push(`${basePath}/${v}`)}>
          View
        </Button>
      ),
    },
  ]

  const statCard = (label: string, value: string, accent?: string) => (
    <div className="rounded-xl border border-border p-4 space-y-1">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className={cn('text-2xl font-bold', accent)}>{value}</p>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Billing</h1>
          <p className="text-sm text-muted-foreground mt-1">{bills.length} total bills</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />Create Bill
        </Button>
      </div>

      {/* KPI stat row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCard('Total Revenue', `₹${totalRevenue.toLocaleString('en-IN')}`, 'text-green-400')}
        {statCard('Pending', `₹${totalPending.toLocaleString('en-IN')}`, 'text-amber-400')}
        {statCard('Overdue', `₹${totalOverdue.toLocaleString('en-IN')}`, 'text-destructive')}
        {statCard('Paid Today', `₹${paidToday.toLocaleString('en-IN')}`)}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker value={dateRange} onChange={setDateRange} placeholder="Filter by date" />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search patient or invoice…"
        emptyMessage="No bills found."
        rowClassName={(row) =>
          (row.status !== 'paid' && row.due_date && isPast(new Date(row.due_date)))
            ? 'border-l-2 border-l-destructive'
            : ''
        }
      />

      <CreateBillModal open={createOpen} onOpenChange={setCreateOpen} onSuccess={load} />
    </div>
  )
}
