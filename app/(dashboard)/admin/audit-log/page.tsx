'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { Eye } from 'lucide-react'
import type { DateRange } from 'react-day-picker'

import DataTable from '@/components/shared/DataTable'
import DateRangePicker from '@/components/shared/DateRangePicker'
import DiffModal from '@/components/modules/audit/DiffModal'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Styling
// ─────────────────────────────────────────────────────────────────────────────

// Twilight Blossom colours mapped to action badges
const ACTION_STYLE: Record<string, string> = {
  INSERT: 'bg-[#E09E80]/15 text-[#E09E80] border-[#E09E80]/20',   // peach
  UPDATE: 'bg-[#F3F4D7]/20 text-[#c8ca9a] border-[#F3F4D7]/30',  // cream
  DELETE: 'bg-[#C76668]/15 text-[#C76668] border-[#C76668]/20',  // rose
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AuditLogPage() {
  const [rows, setRows]                 = useState<any[]>([])
  const [filtered, setFiltered]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [tableFilter, setTableFilter]   = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [userFilter, setUserFilter]     = useState('all')
  const [dateRange, setDateRange]       = useState<DateRange | undefined>()
  const [tableNames, setTableNames]     = useState<string[]>([])
  const [users, setUsers]               = useState<any[]>([])

  // DiffModal state
  const [diffOpen, setDiffOpen]         = useState(false)
  const [diffRow, setDiffRow]           = useState<any | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('audit_log')
      .select('*, profile:profiles(full_name)')
      .order('performed_at', { ascending: false })
      .limit(500)
    setRows(data ?? [])

    // Distinct table names and users for filters
    const names = [...new Set((data ?? []).map((r: any) => r.table_name))].filter(Boolean).sort()
    setTableNames(names as string[])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Also load users for filter
  useEffect(() => {
    supabase.from('profiles').select('id, full_name').order('full_name').then(({ data }) => setUsers(data ?? []))
  }, [])

  // Apply filters
  useEffect(() => {
    let result = rows
    if (tableFilter  !== 'all') result = result.filter((r) => r.table_name  === tableFilter)
    if (actionFilter !== 'all') result = result.filter((r) => r.action       === actionFilter)
    if (userFilter   !== 'all') result = result.filter((r) => r.performed_by === userFilter)
    if (dateRange?.from) {
      result = result.filter((r) => {
        const d = new Date(r.performed_at)
        return d >= dateRange.from! && (!dateRange.to || d <= dateRange.to!)
      })
    }
    setFiltered(result)
  }, [rows, tableFilter, actionFilter, userFilter, dateRange])

  const columns: TableColumn<any>[] = [
    {
      key: 'performed_at',
      label: 'Timestamp',
      sortable: true,
      render: (v) => <span className="font-mono text-xs">{format(new Date(v as string), 'dd MMM yyyy, HH:mm:ss')}</span>,
    },
    {
      key: 'table_name',
      label: 'Table',
      sortable: true,
      render: (v) => <span className="font-mono text-xs text-muted-foreground">{String(v)}</span>,
    },
    {
      key: 'action',
      label: 'Action',
      sortable: true,
      render: (v) => (
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border', ACTION_STYLE[v as string] ?? 'bg-muted text-muted-foreground')}>
          {String(v)}
        </span>
      ),
    },
    {
      key: 'record_id',
      label: 'Record ID',
      render: (v) => <span className="font-mono text-xs text-muted-foreground">{v ? String(v).slice(0, 8) + '…' : '—'}</span>,
    },
    {
      key: 'profile',
      label: 'Performed By',
      render: (_, row) => row.profile?.full_name ?? <span className="text-muted-foreground italic text-xs">System</span>,
    },
    {
      key: 'id',
      label: 'Changes',
      render: (_, row) => row.action === 'UPDATE' ? (
        <Button size="sm" variant="ghost" className="h-7 text-xs gap-1"
          onClick={() => { setDiffRow(row); setDiffOpen(true) }}>
          <Eye className="h-3.5 w-3.5" />View Changes
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <p className="text-sm text-muted-foreground mt-1">{rows.length} entries — last 500 shown</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={tableFilter} onValueChange={setTableFilter}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Table" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tables</SelectItem>
            {tableNames.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="h-8 w-32 text-xs"><SelectValue placeholder="Action" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="INSERT">INSERT</SelectItem>
            <SelectItem value="UPDATE">UPDATE</SelectItem>
            <SelectItem value="DELETE">DELETE</SelectItem>
          </SelectContent>
        </Select>

        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="Performed by" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            {users.map((u: any) => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
          </SelectContent>
        </Select>

        <DateRangePicker value={dateRange} onChange={setDateRange} placeholder="Date range" />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search table, action, record ID…"
        emptyMessage="No audit entries found."
      />

      {/* Diff modal */}
      <DiffModal
        open={diffOpen}
        onOpenChange={setDiffOpen}
        oldData={diffRow?.old_data ?? null}
        newData={diffRow?.new_data ?? null}
        tableName={diffRow?.table_name}
      />
    </div>
  )
}
