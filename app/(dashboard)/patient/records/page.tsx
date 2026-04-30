'use client'

import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { FileText, FlaskConical, Scan, Stethoscope, Scissors, ClipboardList } from 'lucide-react'
import DataTable from '@/components/shared/DataTable'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const TYPE_STYLE: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
  diagnosis:  { label: 'Diagnosis',  class: 'bg-blue-500/10 text-blue-400 border-blue-500/20',   icon: <Stethoscope className="h-3 w-3" /> },
  lab_result: { label: 'Lab Result', class: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: <FlaskConical className="h-3 w-3" /> },
  imaging:    { label: 'Imaging',    class: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: <Scan className="h-3 w-3" /> },
  surgery:    { label: 'Surgery',    class: 'bg-red-500/10 text-red-400 border-red-500/20',       icon: <Scissors className="h-3 w-3" /> },
  general:    { label: 'General',    class: 'bg-muted text-muted-foreground border-border',        icon: <ClipboardList className="h-3 w-3" /> },
}

const COLUMNS: TableColumn<any>[] = [
  {
    key: 'record_type',
    label: 'Type',
    sortable: true,
    render: (v) => {
      const t = TYPE_STYLE[v as string] ?? TYPE_STYLE.general
      return (
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium border', t.class)}>
          {t.icon}{t.label}
        </span>
      )
    },
  },
  { key: 'title', label: 'Title', sortable: true },
  {
    key: 'description',
    label: 'Details',
    render: (v) => (
      <span className="text-sm text-muted-foreground line-clamp-2 max-w-xs">{String(v ?? '—')}</span>
    ),
  },
  {
    key: 'created_at',
    label: 'Date',
    sortable: true,
    render: (v) => format(new Date(v as string), 'dd MMM yyyy'),
  },
]

export default function PatientRecordsPage() {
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
        .from('medical_records')
        .select('id, record_type, title, description, created_at')
        .eq('patient_id', patient.id)
        .order('created_at', { ascending: false })

      setRows(data ?? [])
      setLoading(false)
    }
    load()
  }, [profile?.id])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <FileText className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Patient Records</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{rows.length} record(s) on file</p>
        </div>
      </div>
      <DataTable
        columns={COLUMNS}
        data={rows}
        isLoading={loading}
        searchPlaceholder="Search by title or type…"
        emptyMessage="No medical records on file."
      />
    </div>
  )
}
