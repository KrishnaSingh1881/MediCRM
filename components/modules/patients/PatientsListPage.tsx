'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { differenceInYears, format } from 'date-fns'
import { UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import DataTable from '@/components/shared/DataTable'
import RegisterPatientModal from '@/components/modules/patients/RegisterPatientModal'
import EmergencyProfileModal from '@/components/modules/patients/EmergencyProfileModal'
import { supabase } from '@/lib/supabase/client'
import type { TableColumn } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface PatientRow {
  id: string
  name: string
  age: string
  gender: string
  phone: string
  status: 'active' | 'inactive' | 'deceased'
  registered: string
  profile_id: string
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active:   { label: 'Active',   className: 'bg-green-400/10 text-green-400 border border-green-400/20' },
  inactive: { label: 'Inactive', className: 'bg-amber-400/10 text-amber-400 border border-amber-400/20' },
  deceased: { label: 'Deceased', className: 'bg-muted text-muted-foreground border border-border' },
}

// ─────────────────────────────────────────────────────────────────────────────
// Columns
// ─────────────────────────────────────────────────────────────────────────────

function buildColumns(basePath: string): TableColumn<PatientRow>[] {
  return [
    { key: 'name', label: 'Patient', sortable: true },
    { key: 'age',  label: 'Age',    sortable: true },
    { key: 'gender', label: 'Gender', render: (v) => <span className="capitalize">{String(v)}</span> },
    { key: 'phone', label: 'Phone' },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => {
        const cfg = STATUS_BADGE[String(v)] ?? STATUS_BADGE.inactive
        return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cfg.className}`}>{cfg.label}</span>
      },
    },
    { key: 'registered', label: 'Registered', sortable: true },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <Link href={`${basePath}/${row.id}`} className="text-xs text-primary underline underline-offset-2 hover:opacity-80">
          View Profile →
        </Link>
      ),
    },
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

interface PatientsListPageProps {
  /** Base path for "View Profile" links, e.g. /dashboard/admin/patients */
  basePath: string
  /** Whether to show the "Add Patient" button (admin/receptionist only) */
  canAdd?: boolean
}

export default function PatientsListPage({ basePath, canAdd = true }: PatientsListPageProps) {
  const [rows, setRows] = useState<PatientRow[]>([])
  const [filtered, setFiltered] = useState<PatientRow[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [emergencyOpen, setEmergencyOpen] = useState(false)
  const [newPatientId, setNewPatientId] = useState<string>('')

  async function loadPatients() {
    setLoading(true)
    const { data, error } = await supabase
      .from('patients')
      .select('id, date_of_birth, gender, address, status, registration_date, profiles(full_name, phone)')
      .order('registration_date', { ascending: false })

    if (error) { console.error(error); setLoading(false); return }

    const mapped: PatientRow[] = (data ?? []).map((p: any) => ({
      id: p.id,
      name: p.profiles?.full_name ?? '—',
      age: p.date_of_birth
        ? String(differenceInYears(new Date(), new Date(p.date_of_birth)))
        : '—',
      gender: p.gender ?? '—',
      phone: p.profiles?.phone ?? '—',
      status: p.status,
      registered: p.registration_date ? format(new Date(p.registration_date), 'dd MMM yyyy') : '—',
      profile_id: p.profile_id,
    }))
    setRows(mapped)
    setLoading(false)
  }

  useEffect(() => { loadPatients() }, [])

  useEffect(() => {
    setFiltered(statusFilter === 'all' ? rows : rows.filter((r) => r.status === statusFilter))
  }, [rows, statusFilter])

  const handleRegistered = (patientId: string) => {
    setNewPatientId(patientId)
    setEmergencyOpen(true)
    loadPatients()
  }

  const columns = buildColumns(basePath)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Patients</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {rows.length} registered patients
          </p>
        </div>
        {canAdd && (
          <Button onClick={() => setRegisterOpen(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Add Patient
          </Button>
        )}
      </div>

      {/* Filters + Table */}
      <DataTable
        columns={columns}
        data={filtered}
        isLoading={loading}
        searchPlaceholder="Search by name or phone…"
        emptyMessage="No patients found."
        actions={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="deceased">Deceased</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {/* Modals */}
      <RegisterPatientModal
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        onSuccess={handleRegistered}
      />
      <EmergencyProfileModal
        open={emergencyOpen}
        onOpenChange={setEmergencyOpen}
        patientId={newPatientId}
        onSuccess={loadPatients}
      />
    </div>
  )
}
