'use client'

import React, { useState } from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Loader2, User, Stethoscope, Clock, FileText, Calendar, ExternalLink, ChevronRight } from 'lucide-react'
import Link from 'next/link'

import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import RescheduleModal from './RescheduleModal'
import { cn } from '@/lib/utils'
import type { AppointmentWithDetails, AppointmentStatus } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [],
  no_show:   [],
  cancelled: [],
}

const STATUS_COLOUR: Record<string, string> = {
  pending:   'bg-amber-500/10 text-amber-500 border-amber-500/20',
  confirmed: 'bg-sky-500/10 text-sky-500 border-sky-500/20',
  completed: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  cancelled: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  no_show:   'bg-rose-500/10 text-rose-500 border-rose-500/20',
}

const PRIORITY_COLOUR: Record<string, string> = {
  normal:   'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  urgent:   'bg-orange-500/10 text-orange-500 border-orange-500/20',
  critical: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function AppointmentDetailSheet({
  appointment, open, onOpenChange, onUpdated,
}: {
  appointment: AppointmentWithDetails | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated?: () => void
}) {
  const [status, setStatus] = useState<AppointmentStatus | ''>('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)

  React.useEffect(() => {
    if (appointment) { setStatus(''); setNotes(appointment.notes ?? '') }
  }, [appointment])

  if (!appointment) return null

  const allowedTransitions = VALID_TRANSITIONS[appointment.status] ?? []
  const p = appointment.patient
  const d = appointment.doctor

  const handleSave = async () => {
    if (!status && !notes) return
    setSaving(true)
    try {
      const body: any = {}
      if (status) body.status = status
      if (notes !== appointment.notes) body.notes = notes

      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Update failed')
      toast.success('Appointment updated')
      onUpdated?.()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto border-l bg-card">
          <SheetHeader className="pb-6 border-b">
            <div className="flex items-center gap-2 text-primary mb-1">
              <Calendar className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Appointment Overview</span>
            </div>
            <SheetTitle className="text-2xl font-bold tracking-tight">Details</SheetTitle>
          </SheetHeader>

          <div className="py-6 space-y-8">
            {/* Status & Priority Row */}
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Badge variant="outline" className={cn("px-3 py-1 font-medium capitalize border", STATUS_COLOUR[appointment.status])}>
                  {appointment.status.replace('_', ' ')}
                </Badge>
                {appointment.priority !== 'normal' && (
                  <Badge variant="outline" className={cn("px-3 py-1 font-medium capitalize border", PRIORITY_COLOUR[appointment.priority])}>
                    {appointment.priority}
                  </Badge>
                )}
              </div>
              <div className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded capitalize">
                {appointment.type.replace('_', ' ')}
              </div>
            </div>

            {/* Time Section */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 border border-border/50">
              <div className="p-2 rounded-lg bg-primary/10 text-primary mt-1">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-bold leading-none">
                  {format(new Date(appointment.scheduled_at), 'EEEE, dd MMM yyyy')}
                </p>
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 font-medium">
                  {format(new Date(appointment.scheduled_at), 'hh:mm a')} – {format(new Date(appointment.end_at), 'hh:mm a')}
                  <span className="text-xs font-normal opacity-70">(30 mins)</span>
                </p>
              </div>
            </div>

            {/* People Section */}
            <div className="grid grid-cols-1 gap-6">
              {/* Patient Card */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    <User className="h-3 w-3" />
                    Patient Information
                  </div>
                  <Link 
                    href={`/doctor/patients/${p?.id}`} 
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                    onClick={() => onOpenChange(false)}
                  >
                    View Profile <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                <div className="p-4 rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow">
                  <p className="font-bold text-base">{p?.profile?.full_name ?? '—'}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{p?.profile?.phone ?? 'No phone'}</p>
                  <p className="text-xs text-muted-foreground italic mt-2 opacity-80">Patient ID: {p?.id.split('-')[0]}...</p>
                </div>
              </div>

              {/* Doctor Card */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  <Stethoscope className="h-3 w-3" />
                  Assigned Doctor
                </div>
                <div className="p-4 rounded-xl border bg-card shadow-sm">
                  <p className="font-bold text-base">Dr. {d?.profile?.full_name ?? '—'}</p>
                  <p className="text-sm text-primary font-medium mt-0.5">{d?.specialization ?? 'General'}</p>
                </div>
              </div>
            </div>

            {/* Reason Section */}
            {appointment.reason && (
              <div className="space-y-3 p-4 rounded-xl border bg-sky-500/5 border-sky-500/10">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
                  <FileText className="h-3 w-3" />
                  Clinical Reason
                </div>
                <p className="text-sm leading-relaxed">{appointment.reason}</p>
              </div>
            )}

            <Separator />

            {/* Actions / Update Section */}
            {allowedTransitions.length > 0 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Update Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as AppointmentStatus)}>
                    <SelectTrigger className="h-11 rounded-lg">
                      <SelectValue placeholder="Move to next stage..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allowedTransitions.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize py-3">
                          {s.replace('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Internal Notes</Label>
                  <Textarea 
                    rows={4} 
                    placeholder="Add clinical notes or observations..."
                    className="rounded-xl resize-none"
                    value={notes} 
                    onChange={(e) => setNotes(e.target.value)} 
                  />
                </div>
              </div>
            )}

            {/* Secondary Actions */}
            {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
              <Button 
                variant="outline" 
                className="w-full h-11 rounded-xl gap-2 hover:bg-muted" 
                onClick={() => setRescheduleOpen(true)}
              >
                Reschedule Appointment <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>

          <SheetFooter className="mt-8">
            {allowedTransitions.length > 0 && (
              <Button 
                onClick={handleSave} 
                disabled={saving || (!status && notes === appointment.notes)} 
                className="w-full h-12 text-base font-bold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
              >
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save Changes'}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <RescheduleModal
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        appointment={appointment}
        onSuccess={() => { 
          setRescheduleOpen(false)
          onUpdated?.()
          onOpenChange(false) 
        }}
      />
    </>
  )
}
