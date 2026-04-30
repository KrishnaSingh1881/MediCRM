'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format, startOfMonth } from 'date-fns'
import { CalendarDays, LayoutList, Plus, Users } from 'lucide-react'
import type { DateRange } from 'react-day-picker'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import DataTable from '@/components/shared/DataTable'
import DateRangePicker from '@/components/shared/DateRangePicker'
import AppointmentCalendar from '@/components/modules/appointments/AppointmentCalendar'
import AppointmentDetailSheet from '@/components/modules/appointments/AppointmentDetailSheet'
import BookAppointmentModal from '@/components/modules/appointments/BookAppointmentModal'
import WalkInModal from '@/components/modules/appointments/WalkInModal'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { TableColumn, AppointmentWithDetails, AppointmentStatus } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Status badge colours
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  confirmed: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  no_show:   'bg-destructive/10 text-destructive border-destructive/20',
}

const PRIORITY_STYLE: Record<string, string> = {
  normal:   '',
  urgent:   'border-l-4 border-l-amber-400',
  critical: 'border-l-4 border-l-destructive',
}

// ─────────────────────────────────────────────────────────────────────────────
// Column definitions
// ─────────────────────────────────────────────────────────────────────────────

const COLUMNS: TableColumn<AppointmentWithDetails>[] = [
  {
    key: 'scheduled_at',
    label: 'Date & Time',
    sortable: true,
    render: (v) => (
      <div>
        <p className="text-sm font-medium">{format(new Date(v as string), 'dd MMM yyyy')}</p>
        <p className="text-xs text-muted-foreground">{format(new Date(v as string), 'h:mm a')}</p>
      </div>
    ),
  },
  {
    key: 'patient',
    label: 'Patient',
    render: (_, row) => <span className="font-medium">{(row.patient as any)?.profile?.full_name ?? '—'}</span>,
  },
  {
    key: 'doctor',
    label: 'Doctor',
    render: (_, row) => <span>Dr. {(row.doctor as any)?.profile?.full_name ?? '—'}</span>,
  },
  {
    key: 'type',
    label: 'Type',
    render: (v) => <span className="capitalize text-sm">{String(v).replace('_', ' ')}</span>,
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
    key: 'priority',
    label: 'Priority',
    render: (v) => v === 'normal' ? null : (
      <span className={cn('text-xs font-medium capitalize', v === 'urgent' ? 'text-amber-400' : 'text-destructive')}>
        {String(v)}
      </span>
    ),
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface AppointmentsListPageProps {
  /** If set, limits appointments to this doctor_id (doctor role view) */
  doctorId?: string
  canCreate?: boolean
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AppointmentsListPage({ doctorId, canCreate = true }: AppointmentsListPageProps) {
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>([])
  const [filtered, setFiltered] = useState<AppointmentWithDetails[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [calendarDate, setCalendarDate] = useState<string | null>(null)

  // View toggle
  const [view, setView] = useState<'table' | 'calendar'>('table')
  const [calMonth, setCalMonth] = useState(startOfMonth(new Date()))

  // Modals
  const [bookOpen, setBookOpen] = useState(false)
  const [walkInOpen, setWalkInOpen] = useState(false)
  const [selected, setSelected] = useState<AppointmentWithDetails | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('appointments')
      .select('*, patient:patients(*, profile:profiles(*)), doctor:doctors(*, profile:profiles(*))')
      .order('scheduled_at', { ascending: false })

    if (doctorId) q = q.eq('doctor_id', doctorId)

    const { data } = await q
    setAppointments((data as AppointmentWithDetails[]) ?? [])
    setLoading(false)
  }, [doctorId])

  useEffect(() => { load() }, [load])

  // Apply filters
  useEffect(() => {
    let result = appointments
    if (statusFilter !== 'all') result = result.filter((a) => a.status === statusFilter)
    if (calendarDate) result = result.filter((a) => format(new Date(a.scheduled_at), 'yyyy-MM-dd') === calendarDate)
    if (dateRange?.from) {
      result = result.filter((a) => {
        const d = new Date(a.scheduled_at)
        return d >= dateRange.from! && (!dateRange.to || d <= dateRange.to)
      })
    }
    setFiltered(result)
  }, [appointments, statusFilter, calendarDate, dateRange])

  const cols: TableColumn<AppointmentWithDetails>[] = [
    ...COLUMNS,
    {
      key: 'id',
      label: '',
      render: (_, row) => (
        <Button size="sm" variant="ghost" className="h-7 text-xs"
          onClick={() => { setSelected(row); setSheetOpen(true) }}>
          View →
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Appointments</h1>
          <p className="text-sm text-muted-foreground mt-1">{appointments.length} total appointments</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-border p-0.5">
            <button onClick={() => setView('table')}
              className={cn('p-1.5 rounded-md transition-colors', view === 'table' ? 'bg-muted' : 'hover:bg-muted/40')}>
              <LayoutList className="h-4 w-4" />
            </button>
            <button onClick={() => setView('calendar')}
              className={cn('p-1.5 rounded-md transition-colors', view === 'calendar' ? 'bg-muted' : 'hover:bg-muted/40')}>
              <CalendarDays className="h-4 w-4" />
            </button>
          </div>
          {canCreate && (
            <>
              <Button variant="outline" size="sm" onClick={() => setWalkInOpen(true)} className="gap-1.5">
                <Users className="h-4 w-4" />Walk-in
              </Button>
              <Button size="sm" onClick={() => setBookOpen(true)} className="gap-1.5">
                <Plus className="h-4 w-4" />Book Appointment
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="no_show">No Show</SelectItem>
          </SelectContent>
        </Select>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
        {calendarDate && (
          <button onClick={() => setCalendarDate(null)}
            className="text-xs text-primary underline underline-offset-2">
            Clear day filter ({calendarDate})
          </button>
        )}
      </div>

      {/* Calendar or Table */}
      {view === 'calendar' ? (
        <AppointmentCalendar
          appointments={filtered}
          month={calMonth}
          selectedDate={calendarDate}
          onDayClick={(_, dateStr) => setCalendarDate(dateStr)}
        />
      ) : (
        <DataTable
          columns={cols}
          data={filtered}
          isLoading={loading}
          searchPlaceholder="Search patient or doctor…"
          emptyMessage="No appointments found."
        />
      )}

      {/* Modals */}
      <BookAppointmentModal open={bookOpen} onOpenChange={setBookOpen} onSuccess={load} />
      <WalkInModal open={walkInOpen} onOpenChange={setWalkInOpen} onSuccess={load} />
      <AppointmentDetailSheet
        appointment={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onUpdated={load}
      />
    </div>
  )
}
