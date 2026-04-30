'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { Plus, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
  {
    key: 'patient_name',
    label: 'Patient',
    sortable: true,
    render: (v) => <span className="font-medium">{String(v)}</span>,
  },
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
    label: 'Actions',
    render: (v) => (
      <div className="flex items-center gap-2">
        <Link href={`/dashboard/doctor/prescriptions/${v}`} className="text-xs text-primary underline underline-offset-2">
          View
        </Link>
        <a href={`/api/prescriptions/${v}/pdf`} target="_blank" rel="noopener noreferrer"
           className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
          <Download className="h-3 w-3" />PDF
        </a>
      </div>
    ),
  },
]

export default function DoctorPrescriptionsPage() {
  const { profile } = useUser()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return
    async function load() {
      setLoading(true)
      const { data: doctor } = await supabase.from('doctors').select('id').eq('profile_id', profile!.id).single()
      if (!doctor) { setLoading(false); return }

      const { data } = await supabase
        .from('prescriptions')
        .select('*, patients(profiles(full_name))')
        .eq('doctor_id', doctor.id)
        .order('created_at', { ascending: false })

      setRows((data ?? []).map((rx: any) => ({
        ...rx,
        patient_name: rx.patients?.profiles?.full_name ?? '—',
      })))
      setLoading(false)
    }
    load()
  }, [profile?.id])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Prescriptions</h1>
          <p className="text-sm text-muted-foreground mt-1">{rows.length} prescriptions issued</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/doctor/prescriptions/new" className="gap-2">
            <Plus className="h-4 w-4" />New Prescription
          </Link>
        </Button>
      </div>
      <DataTable
        columns={COLUMNS}
        data={rows}
        isLoading={loading}
        searchPlaceholder="Search patient or diagnosis…"
        emptyMessage="No prescriptions yet."
      />
    </div>
  )
}
