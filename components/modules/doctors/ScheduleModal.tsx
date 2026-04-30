'use client'

import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase/client'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const daySchema = z.object({
  enabled: z.boolean(),
  start_time: z.string(),
  end_time: z.string(),
  slot_duration_minutes: z.coerce.number().min(5).max(120),
  buffer_minutes: z.coerce.number().min(0).max(60),
  max_emergency_slots: z.coerce.number().min(0).max(20),
})

const schema = z.object({
  days: z.array(daySchema).length(7),
})

type FormValues = z.infer<typeof schema>

interface ScheduleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  doctorId: string
  onSuccess?: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Default values
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_DAY = {
  enabled: false,
  start_time: '09:00',
  end_time: '17:00',
  slot_duration_minutes: 15,
  buffer_minutes: 5,
  max_emergency_slots: 2,
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function ScheduleModal({ open, onOpenChange, doctorId, onSuccess }: ScheduleModalProps) {
  const [loading, setLoading] = useState(false)

  const { register, control, handleSubmit, watch, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { days: DAYS.map(() => ({ ...DEFAULT_DAY })) },
  })

  // Load existing schedule on open
  useEffect(() => {
    if (!open) return
    async function load() {
      const { data } = await supabase
        .from('doctor_schedules')
        .select('*')
        .eq('doctor_id', doctorId)

      if (!data || data.length === 0) return

      const days = DAYS.map((_, dow) => {
        const row = data.find((r: any) => r.day_of_week === dow)
        if (!row) return { ...DEFAULT_DAY }
        return {
          enabled: row.is_active,
          start_time: row.start_time.slice(0, 5),
          end_time: row.end_time.slice(0, 5),
          slot_duration_minutes: row.slot_duration_minutes,
          buffer_minutes: row.buffer_minutes,
          max_emergency_slots: row.max_emergency_slots,
        }
      })
      reset({ days })
    }
    load()
  }, [open, doctorId, reset])

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      // Build upsert rows for enabled days; delete rows for disabled days
      const upsertRows = data.days
        .map((day, dow) => ({ day, dow }))
        .filter(({ day }) => day.enabled)
        .map(({ day, dow }) => ({
          doctor_id: doctorId,
          day_of_week: dow,
          start_time: day.start_time,
          end_time: day.end_time,
          slot_duration_minutes: day.slot_duration_minutes,
          buffer_minutes: day.buffer_minutes,
          max_emergency_slots: day.max_emergency_slots,
          is_active: true,
        }))

      const disabledDows = data.days
        .map((day, dow) => ({ day, dow }))
        .filter(({ day }) => !day.enabled)
        .map(({ dow }) => dow)

      // Delete disabled days
      if (disabledDows.length > 0) {
        await supabase
          .from('doctor_schedules')
          .delete()
          .eq('doctor_id', doctorId)
          .in('day_of_week', disabledDows)
      }

      // Upsert enabled days
      if (upsertRows.length > 0) {
        const { error } = await supabase
          .from('doctor_schedules')
          .upsert(upsertRows, { onConflict: 'doctor_id,day_of_week' })
        if (error) throw error
      }

      toast.success('Schedule saved successfully')
      onOpenChange(false)
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save schedule')
    } finally {
      setLoading(false)
    }
  }

  const days = watch('days')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Weekly Schedule</DialogTitle>
          <p className="text-sm text-muted-foreground">Toggle days on/off and set slot configuration.</p>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 py-1">
          {DAYS.map((dayName, dow) => (
            <div
              key={dow}
              className={`border rounded-lg p-4 transition-colors ${
                days[dow]?.enabled ? 'border-primary/30 bg-primary/5' : 'border-border opacity-60'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <Controller
                  name={`days.${dow}.enabled`}
                  control={control}
                  render={({ field }) => (
                    <input
                      type="checkbox"
                      id={`day-${dow}`}
                      checked={field.value}
                      onChange={field.onChange}
                      className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
                    />
                  )}
                />
                <label htmlFor={`day-${dow}`} className="text-sm font-medium cursor-pointer">
                  {dayName}
                </label>
              </div>

              {days[dow]?.enabled && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="space-y-1">
                    <Label className="text-xs">Start</Label>
                    <Input type="time" className="h-8 text-xs" {...register(`days.${dow}.start_time`)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">End</Label>
                    <Input type="time" className="h-8 text-xs" {...register(`days.${dow}.end_time`)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Slot (min)</Label>
                    <Input type="number" min={5} className="h-8 text-xs" {...register(`days.${dow}.slot_duration_minutes`)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Buffer (min)</Label>
                    <Input type="number" min={0} className="h-8 text-xs" {...register(`days.${dow}.buffer_minutes`)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Emergency slots</Label>
                    <Input type="number" min={0} className="h-8 text-xs" {...register(`days.${dow}.max_emergency_slots`)} />
                  </div>
                </div>
              )}
            </div>
          ))}

          <DialogFooter className="pt-2" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save Schedule
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
