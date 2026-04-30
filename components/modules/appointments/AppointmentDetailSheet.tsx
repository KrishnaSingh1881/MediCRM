'use client'

import React, { useState } from 'react'
import { format, addMinutes } from 'date-fns'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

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

// Valid forward-only transitions per REQ-APT-5
const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['completed', 'no_show', 'cancelled'],
  completed: [],
  no_show:   [],
  cancelled: [],
}

const STATUS_COLOUR: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  confirmed: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
  no_show:   'bg-destructive/10 text-destructive border-destructive/20',
}

const PRIORITY_COLOUR: Record<string, string> = {
  normal:   'bg-muted text-muted-foreground',
  urgent:   'bg-amber-400/10 text-amber-400',
  critical: 'bg-destructive/10 text-destructive',
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────calls──────────
// ─────────────────────────────────────────────────────────────────────────────

interface AppointmentDetailSheetProps {
  appointment: AppointmentWithDetails | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated?: () => void
}

export default function AppointmentDetailSheet({
  appointment, open, onOpenChange, onUpdated,
}: AppointmentDetailSheetProps) {
  const [status, setStatus] = useState<AppointmentStatus | ''>('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)

  // Reset local state when appointment changes
  React.useEffect(() => {
    if (appointment) { setStatus(''); setNotes(appointment.notes ?? '') }
  }, [appointment])

  if (!appointment) return null

  const allowedTransitions = VALID_TRANSITIONS[appointment.status] ?? []

  const handleSave = async () => {
    if (!status && !notes) return
    setSaving(true)
    try {
      const body: Record<string, string> = {}
      if (status) body.status = status
      if (notes !== appointment.notes) body.notes = notes

      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Update failed')
      toast.success('Appointment updated')
      onUpdated?.()
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  const p = appointment.patient
  const d = appointment.doctor

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="mb-5">
            <SheetTitle>Appointment Details</SheetTitle>
          </SheetHeader>

          {/* Status + Priority */}
          <div className="flex gap-2 mb-5">
            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border capitalize', STATUS_COLOUR[appointment.status])}>
              {appointment.status.replace('_', ' ')}
            </span>
            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize', PRIORITY_COLOUR[appointment.priority])}>
              {appointment.priority}
            </span>
            <span className="ml-auto text-xs text-muted-foreground capitalize">
              {appointment.type.replace('_', ' ')}
            </span>
          </div>

          {/* Date/Time */}
          <div className="mb-5">
            <p className="text-lg font-semibold">
              {format(new Date(appointment.scheduled_at), 'EEEE, dd MMMM yyyy')}
            </p>
            <p className="text-sm text-muted-foreground">
              {format(new Date(appointment.scheduled_at), 'h:mm a')} – {format(new Date(appointment.end_at), 'h:mm a')}
            </p>
          </div>

          <Separator className="my-4" />

          {/* Patient */}
          <div className="mb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Patient</p>
            <p className="font-medium">{p?.profile?.full_name ?? '—'}</p>
            <p className="text-sm text-muted-foreground">{p?.profile?.phone}</p>
            {/* Emergency summary */}
          </div>

          {/* Doctor */}
          <div className="mb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Doctor</p>
            <p className="font-medium">Dr. {d?.profile?.full_name ?? '—'}</p>
            <p className="text-sm text-muted-foreground">{d?.specialization}</p>
          </div>

          {appointment.reason && (
            <div className="mb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Reason</p>
              <p className="text-sm">{appointment.reason}</p>
            </div>
          )}

          <Separator className="my-4" />

          {/* Actions */}
          {allowedTransitions.length > 0 && (
            <div className="space-y-3 mb-4">
              <div className="space-y-1.5">
                <Label>Update Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as AppointmentStatus)}>
                  <SelectTrigger><SelectValue placeholder="Select new status…" /></SelectTrigger>
                  <SelectContent>
                    {allowedTransitions.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>
          )}

          {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
            <Button variant="outline" size="sm" className="w-full mb-3" onClick={() => setRescheduleOpen(true)}>
              Reschedule
            </Button>
          )}

          <SheetFooter>
            {allowedTransitions.length > 0 && (
              <Button onClick={handleSave} disabled={saving || (!status && notes === appointment.notes)} className="w-full">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Changes
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <RescheduleModal
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        appointment={appointment}
        onSuccess={() => { setRescheduleOpen(false); onUpdated?.(); onOpenChange(false) }}
      />
    </>
  )
}
