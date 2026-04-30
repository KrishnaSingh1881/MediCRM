'use client'

import React, { useState, useEffect } from 'react'
import { differenceInYears, format } from 'date-fns'
import {
  Stethoscope, Mail, Phone, Calendar, Users, ArrowLeftRight, Settings, Edit2
} from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import ScheduleModal from '@/components/modules/doctors/ScheduleModal'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { DoctorWithProfile, Appointment } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminDoctorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: doctorId } = React.use(params)
  const [doctor, setDoctor] = useState<DoctorWithProfile | null>(null)
  const [schedules, setSchedules] = useState<any[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [togglingActive, setTogglingActive] = useState(false)

  async function load() {
    setLoading(true)
    const [docRes, schedRes, apptRes] = await Promise.all([
      supabase.from('doctors').select('*, profile:profiles(*)').eq('id', doctorId).single(),
      supabase.from('doctor_schedules').select('*').eq('doctor_id', doctorId).order('day_of_week'),
      supabase.from('appointments').select('*').eq('doctor_id', doctorId).order('scheduled_at', { ascending: false }).limit(20),
    ])
    setDoctor(docRes.data as DoctorWithProfile | null)
    setSchedules(schedRes.data ?? [])
    setAppointments(apptRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [doctorId])

  const toggleActive = async () => {
    if (!doctor) return
    setTogglingActive(true)
    await supabase.from('doctors').update({ is_active: !doctor.is_active }).eq('id', doctorId)
    setDoctor({ ...doctor, is_active: !doctor.is_active })
    setTogglingActive(false)
  }

  if (loading) return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6">
      <div className="h-80 rounded-xl bg-muted animate-pulse" />
      <div className="h-80 rounded-xl bg-muted animate-pulse" />
    </div>
  )

  if (!doctor) return <div className="text-center py-20 text-muted-foreground">Doctor not found.</div>

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
      {/* ── Left ─────────────────────────────────────────────────────────── */}
      <Card className="p-5 space-y-5">
        <div className="flex flex-col items-center text-center gap-3">
          <Avatar size="lg" className="h-20 w-20 text-2xl">
            <AvatarImage src={doctor.profile?.avatar_url ?? ''} />
            <AvatarFallback>{doctor.profile?.full_name?.charAt(0) ?? 'D'}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-lg font-bold">Dr. {doctor.profile?.full_name}</h2>
            <p className="text-sm text-primary flex items-center justify-center gap-1 mt-0.5">
              <Stethoscope className="h-3.5 w-3.5" />{doctor.specialization}
            </p>
          </div>
          <Button
            variant={doctor.is_active ? 'destructive' : 'default'}
            size="sm"
            onClick={toggleActive}
            disabled={togglingActive}
            className="w-full"
          >
            {doctor.is_active ? 'Mark Inactive' : 'Mark Active'}
          </Button>
        </div>

        <div className="space-y-2 text-sm border-t border-border pt-4">
          {doctor.profile?.email && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-3.5 w-3.5" /><span className="truncate">{doctor.profile.email}</span>
            </div>
          )}
          {doctor.profile?.phone && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-3.5 w-3.5" /><span>{doctor.profile.phone}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm border-t border-border pt-4">
          {[
            { label: 'Experience', value: `${doctor.experience_years} yrs` },
            { label: 'Fee', value: `₹${Number(doctor.consultation_fee).toFixed(0)}` },
            { label: 'Qualification', value: doctor.qualification ?? '—' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
              <p className="font-medium text-sm">{value}</p>
            </div>
          ))}
        </div>

        {doctor.bio && (
          <p className="text-xs text-muted-foreground border-t border-border pt-4 leading-relaxed">{doctor.bio}</p>
        )}
      </Card>

      {/* ── Right ────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="schedule" className="w-full">
        <TabsList className="mb-5">
          <TabsTrigger value="schedule"><Settings className="h-3.5 w-3.5 mr-1.5" />Schedule</TabsTrigger>
          <TabsTrigger value="appointments"><Calendar className="h-3.5 w-3.5 mr-1.5" />Appointments</TabsTrigger>
        </TabsList>

        {/* Schedule Tab */}
        <TabsContent value="schedule">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Weekly Schedule</h3>
            <Button variant="outline" size="sm" onClick={() => setScheduleOpen(true)} className="gap-1.5">
              <Edit2 className="h-3.5 w-3.5" />Edit Schedule
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAY_NAMES.map((day, dow) => {
              const s = schedules.find((r) => r.day_of_week === dow)
              return (
                <div
                  key={dow}
                  className={cn(
                    'rounded-lg p-3 text-center border',
                    s ? 'border-primary/30 bg-primary/5' : 'border-border opacity-40'
                  )}
                >
                  <p className="text-[10px] font-semibold uppercase text-muted-foreground mb-1">{day}</p>
                  {s ? (
                    <>
                      <p className="text-[11px] font-medium">{s.start_time.slice(0, 5)}</p>
                      <p className="text-[10px] text-muted-foreground">to</p>
                      <p className="text-[11px] font-medium">{s.end_time.slice(0, 5)}</p>
                      <p className="text-[10px] text-primary mt-1">{s.slot_duration_minutes}m</p>
                    </>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">Off</p>
                  )}
                </div>
              )
            })}
          </div>
        </TabsContent>

        {/* Appointments Tab */}
        <TabsContent value="appointments">
          <div className="space-y-2">
            {appointments.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">No appointments.</div>
            ) : appointments.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                <div>
                  <p className="text-sm font-medium">{format(new Date(a.scheduled_at), 'dd MMM yyyy, h:mm a')}</p>
                  <p className="text-xs text-muted-foreground capitalize">{a.type.replace('_', ' ')}</p>
                </div>
                <span className="text-xs capitalize text-muted-foreground">{a.status}</span>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <ScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        doctorId={doctorId}
        onSuccess={load}
      />
    </div>
  )
}
