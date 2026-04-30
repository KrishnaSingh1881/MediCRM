'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { differenceInYears, format } from 'date-fns'
import { AlertTriangle, Calendar, ClipboardList, FileText, ReceiptIndianRupee, Clock } from 'lucide-react'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import InteractionTimeline from '@/components/shared/InteractionTimeline'
import { supabase } from '@/lib/supabase/client'
import { useRole } from '@/hooks/useRole'
import { cn } from '@/lib/utils'
import type {
  PatientFullProfile,
  Appointment,
  MedicalRecord,
  Prescription,
  Bill,
  Interaction,
} from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface PatientProfileTabsProps {
  patientId: string
  fullProfile: PatientFullProfile
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_COLOURS: Record<string, string> = {
  // Appointment status
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  confirmed: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  no_show:   'bg-destructive/10 text-destructive border-destructive/20',
  // Bill status
  paid:      'bg-green-400/10 text-green-400 border-green-400/20',
  partial:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  overdue:   'bg-destructive/10 text-destructive border-destructive/20',
  // Prescription status
  active:    'bg-primary/10 text-primary border-primary/20',
  expired:   'bg-muted text-muted-foreground border-border',
  // Record type
  diagnosis: 'bg-primary/10 text-primary border-primary/20',
  lab_result:'bg-rose-400/10 text-rose-400 border-rose-400/20',
  imaging:   'bg-blue-400/10 text-blue-400 border-blue-400/20',
  surgery:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  general:   'bg-muted text-muted-foreground border-border',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border', STATUS_COLOURS[status] ?? STATUS_COLOURS.general)}>
      {status.replace('_', ' ')}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function PatientProfileTabs({ patientId, fullProfile }: PatientProfileTabsProps) {
  const { isReceptionist } = useRole()
  const { patient, profile, latest_appointment, open_follow_ups, outstanding_balance } = fullProfile

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [bills, setBills] = useState<Bill[]>([])
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTabData() {
      setLoading(true)
      const [appts, recs, rxs, billRows, ints] = await Promise.all([
        supabase.from('appointments').select('*').eq('patient_id', patientId).order('scheduled_at', { ascending: false }),
        supabase.from('medical_records').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
        supabase.from('prescriptions').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
        supabase.from('bills').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
        supabase.from('interactions').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
      ])
      setAppointments(appts.data ?? [])
      setRecords(recs.data ?? [])
      setPrescriptions(rxs.data ?? [])
      setBills(billRows.data ?? [])
      setInteractions(ints.data ?? [])
      setLoading(false)
    }
    fetchTabData()
  }, [patientId])

  const age = patient.date_of_birth
    ? differenceInYears(new Date(), new Date(patient.date_of_birth))
    : null

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="flex-wrap h-auto gap-1 mb-6">
        <TabsTrigger value="overview"><Clock className="h-3.5 w-3.5 mr-1.5" />Overview</TabsTrigger>
        <TabsTrigger value="appointments"><Calendar className="h-3.5 w-3.5 mr-1.5" />Appointments</TabsTrigger>
        {!isReceptionist && (
          <TabsTrigger value="records"><FileText className="h-3.5 w-3.5 mr-1.5" />Medical Records</TabsTrigger>
        )}
        {!isReceptionist && (
          <TabsTrigger value="prescriptions"><ClipboardList className="h-3.5 w-3.5 mr-1.5" />Prescriptions</TabsTrigger>
        )}
        <TabsTrigger value="billing"><ReceiptIndianRupee className="h-3.5 w-3.5 mr-1.5" />Billing</TabsTrigger>
        <TabsTrigger value="timeline"><AlertTriangle className="h-3.5 w-3.5 mr-1.5" />Timeline</TabsTrigger>
      </TabsList>

      {/* ── Overview ─────────────────────────────────────────────────────── */}
      <TabsContent value="overview">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            { label: 'Registration Date', value: patient.registration_date ? format(new Date(patient.registration_date), 'dd MMM yyyy') : '—' },
            { label: 'Age', value: age != null ? `${age} yrs` : '—' },
            { label: 'Total Appointments', value: appointments.length },
            { label: 'Last Appointment', value: latest_appointment ? format(new Date(latest_appointment.scheduled_at), 'dd MMM yyyy') : 'None' },
            { label: 'Open Follow-ups', value: open_follow_ups?.length ?? 0 },
            { label: 'Outstanding Balance', value: outstanding_balance != null ? `₹${outstanding_balance.toFixed(2)}` : '₹0.00' },
          ].map(({ label, value }) => (
            <Card key={label} className="p-4 space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
              <p className="text-lg font-semibold">{value}</p>
            </Card>
          ))}
        </div>
      </TabsContent>

      {/* ── Appointments ─────────────────────────────────────────────────── */}
      <TabsContent value="appointments">
        <div className="space-y-2">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>
          ) : appointments.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm">No appointments yet.</div>
          ) : (
            appointments.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                <div>
                  <p className="text-sm font-medium">{format(new Date(a.scheduled_at), 'dd MMM yyyy, h:mm a')}</p>
                  <p className="text-xs text-muted-foreground capitalize">{a.type.replace('_', ' ')}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))
          )}
        </div>
      </TabsContent>

      {/* ── Medical Records ───────────────────────────────────────────────── */}
      {!isReceptionist && (
        <TabsContent value="records">
          <div className="space-y-2">
            {loading ? (
              <div className="py-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>
            ) : records.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">No medical records yet.</div>
            ) : (
              records.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.record_type} />
                      <p className="text-sm font-medium">{r.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{format(new Date(r.created_at), 'dd MMM yyyy')}</p>
                  </div>
                  {r.file_url && (
                    <a href={r.file_url} target="_blank" rel="noopener noreferrer"
                       className="text-xs text-primary underline underline-offset-2">
                      View File
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </TabsContent>
      )}

      {/* ── Prescriptions ─────────────────────────────────────────────────── */}
      {!isReceptionist && (
        <TabsContent value="prescriptions">
          <div className="space-y-2">
            {loading ? (
              <div className="py-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>
            ) : prescriptions.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">No prescriptions yet.</div>
            ) : (
              prescriptions.map((rx) => (
                <div key={rx.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{rx.diagnosis}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(rx.created_at), 'dd MMM yyyy')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={rx.status} />
                    <Link href={`/api/prescriptions/${rx.id}/pdf`} target="_blank"
                          className="text-xs text-primary underline underline-offset-2">
                      Download
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      )}

      {/* ── Billing ───────────────────────────────────────────────────────── */}
      <TabsContent value="billing">
        <div className="space-y-2">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>
          ) : bills.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm">No bills yet.</div>
          ) : (
            bills.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                <div>
                  <p className="text-sm font-medium">₹{Number(b.total_amount).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">
                    Paid: ₹{Number(b.paid_amount).toFixed(2)} · Due {b.due_date ? format(new Date(b.due_date), 'dd MMM yyyy') : '—'}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))
          )}
        </div>
      </TabsContent>

      {/* ── Interaction Timeline ──────────────────────────────────────────── */}
      <TabsContent value="timeline">
        <InteractionTimeline interactions={interactions} isLoading={loading} />
      </TabsContent>
    </Tabs>
  )
}
