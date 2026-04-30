'use client'

import React, { useState, useEffect } from 'react'
import { format, addMinutes } from 'date-fns'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import SlotPicker from '@/components/shared/SlotPicker'
import { getDoctorAvailableSlots } from '@/lib/utils'
import { supabase } from '@/lib/supabase/client'
import type { AppointmentWithDetails, TimeSlot } from '@/types'

interface RescheduleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment: AppointmentWithDetails | null
  onSuccess?: () => void
}

export default function RescheduleModal({ open, onOpenChange, appointment, onSuccess }: RescheduleModalProps) {
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [slotDuration, setSlotDuration] = useState(15)

  useEffect(() => {
    if (!date || !appointment?.doctor_id) { setSlots([]); return }
    setSlotsLoading(true)
    setSelected(null)
    const dow = new Date(date).getDay()
    supabase.from('doctor_schedules').select('slot_duration_minutes')
      .eq('doctor_id', appointment.doctor_id).eq('day_of_week', dow).single()
      .then(({ data }) => { if (data) setSlotDuration(data.slot_duration_minutes) })
    getDoctorAvailableSlots(appointment.doctor_id, date)
      .then(setSlots).finally(() => setSlotsLoading(false))
  }, [date, appointment?.doctor_id])

  const handleReschedule = async () => {
    if (!selected || !appointment) return
    setSaving(true)
    try {
      const [h, m] = selected.split(':').map(Number)
      const scheduledAt = new Date(date)
      scheduledAt.setHours(h, m, 0, 0)
      const endAt = addMinutes(scheduledAt, slotDuration)

      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scheduled_at: scheduledAt.toISOString(),
          end_at: endAt.toISOString(),
          status: 'confirmed',
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Reschedule failed')
      toast.success('Appointment rescheduled')
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reschedule Appointment</DialogTitle>
          {appointment && (
            <p className="text-sm text-muted-foreground">
              Current: {format(new Date(appointment.scheduled_at), 'dd MMM yyyy, h:mm a')}
            </p>
          )}
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="rs_date">New Date</Label>
            <Input id="rs_date" type="date" min={format(new Date(), 'yyyy-MM-dd')} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {date && (
            <div className="space-y-2">
              <Label>Available Slots</Label>
              <SlotPicker slots={slots} selected={selected} onSelect={setSelected} isLoading={slotsLoading} />
            </div>
          )}
        </div>
        <DialogFooter className="pt-2" showCloseButton>
          <Button onClick={handleReschedule} disabled={saving || !selected}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Confirm Reschedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
