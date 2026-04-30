'use client'

import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { Download } from 'lucide-react'
import DataTable from '@/components/shared/DataTable'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const STATUS_STYLE: Record<string, string> = {
  active:    'bg-primary/10 text-primary border-primary/20',
  expired:   'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
}

const COLUMNS: TableColumn<any>[] = [
  { key: 'diagnosis', label: 'Diagnosis', sortable: true },
  {
    key: 'created_at',
    label: 'Issued On',
    sortable: true,
    render: (v) => format(new Date(v as string), 'dd MMM yyyy'),
  },
  {
    key: 'valid_until',
    label: 'Valid Until',
    render: (v) => v ? format(new Date(v as string), 'dd MMM yyyy') : '—',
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
      <a href={`/api/prescriptions/${v}/pdf`} target="_blank" rel="noopener noreferrer"
         className="inline-flex items-center gap-1 text-xs text-primary underline underline-offset-2 hover:opacity-80">
        <Download className="h-3 w-3" />Download PDF
      </a>
    ),
  },
]

export default function PatientPrescriptionsPage() {
  const { profile } = useUser()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    async function load() {
      setLoading(true)
      const { data: patient } = await supabase
        .from('patients').select('id').eq('profile_id', profile!.id).single()

      if (!patient) { setLoading(false); return }

      const { data } = await supabase
        .from('prescriptions')
        .select('*')
        .eq('patient_id', patient.id)
        .order('created_at', { ascending: false })

      setRows(data ?? [])
      setLoading(false)
    }
    load()
  }, [profile?.id])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Prescriptions</h1>
        <p className="text-sm text-muted-foreground mt-1">{rows.length} prescription(s) on record</p>
      </div>
      <DataTable
        columns={COLUMNS}
        data={rows}
        isLoading={loading}
        searchPlaceholder="Search by diagnosis…"
        emptyMessage="No prescriptions on record."
      />
    </div>
  )
}
