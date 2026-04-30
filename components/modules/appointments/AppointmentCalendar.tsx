'use client'

import React, { useMemo } from 'react'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  startOfWeek, endOfWeek, isSameMonth, isToday, isSameDay,
} from 'date-fns'
import { cn } from '@/lib/utils'
import type { Appointment } from '@/types'

interface AppointmentCalendarProps {
  appointments: Appointment[]
  month: Date
  /** Called when user clicks a day; caller can filter the table */
  onDayClick?: (date: Date | null, dateStr: string | null) => void
  selectedDate?: string | null
}

const STATUS_DOT: Record<string, string> = {
  pending:   'bg-amber-400',
  confirmed: 'bg-blue-400',
  completed: 'bg-green-400',
  cancelled: 'bg-muted-foreground',
  no_show:   'bg-destructive',
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function AppointmentCalendar({ appointments, month, onDayClick, selectedDate }: AppointmentCalendarProps) {
  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 })
    const end   = endOfWeek(endOfMonth(month),   { weekStartsOn: 0 })
    return eachDayOfInterval({ start, end })
  }, [month])

  const countsByDay = useMemo(() => {
    const map: Record<string, Appointment[]> = {}
    appointments.forEach((a) => {
      const key = format(new Date(a.scheduled_at), 'yyyy-MM-dd')
      if (!map[key]) map[key] = []
      map[key].push(a)
    })
    return map
  }, [appointments])

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      {/* Day-of-week header */}
      <div className="grid grid-cols-7 bg-muted/30">
        {DAY_NAMES.map((d) => (
          <div key={d} className="py-2 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-border">
        {calendarDays.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const dayAppts = countsByDay[dateStr] ?? []
          const inMonth  = isSameMonth(day, month)
          const today    = isToday(day)
          const selected = selectedDate === dateStr

          return (
            <button
              key={dateStr}
              onClick={() => onDayClick?.(
                selected ? null : day,
                selected ? null : dateStr
              )}
              className={cn(
                'min-h-[72px] p-1.5 text-left transition-colors group',
                !inMonth && 'opacity-30',
                inMonth && 'hover:bg-muted/30',
                selected && 'bg-primary/5 ring-1 ring-inset ring-primary/30'
              )}
            >
              {/* Day number */}
              <div className={cn(
                'w-6 h-6 flex items-center justify-center rounded-full text-xs mb-1',
                today && 'bg-primary text-primary-foreground font-bold',
                !today && 'text-foreground font-medium'
              )}>
                {format(day, 'd')}
              </div>

              {/* Appointment dots / count */}
              {dayAppts.length > 0 && (
                <div className="space-y-0.5">
                  {dayAppts.length <= 3 ? (
                    dayAppts.map((a) => (
                      <div key={a.id} className={cn('h-1.5 w-full rounded-full', STATUS_DOT[a.status] ?? 'bg-muted')} />
                    ))
                  ) : (
                    <div className="flex items-center gap-1">
                      <div className="h-1.5 flex-1 rounded-full bg-primary" />
                      <span className="text-[10px] text-primary font-medium">+{dayAppts.length}</span>
                    </div>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
