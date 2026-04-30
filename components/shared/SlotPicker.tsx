'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import type { TimeSlot } from '@/types'

interface SlotPickerProps {
  slots: TimeSlot[]
  selected: string | null
  onSelect: (time: string) => void
  isLoading?: boolean
}

/**
 * Grid of time slot buttons. Booked slots are greyed out and non-interactive.
 * Selected slot is highlighted with the primary colour.
 */
export default function SlotPicker({ slots, selected, onSelect, isLoading }: SlotPickerProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-9 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  if (slots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        No slots available for this date.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {slots.map(({ time, available }) => (
        <button
          key={time}
          type="button"
          disabled={!available}
          onClick={() => available && onSelect(time)}
          className={cn(
            'h-9 rounded-lg text-xs font-medium border transition-all',
            !available && 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground border-border',
            available && selected !== time && 'border-border hover:border-primary/60 hover:bg-primary/5',
            available && selected === time && 'bg-primary text-primary-foreground border-primary shadow-sm'
          )}
        >
          {time}
        </button>
      ))}
    </div>
  )
}
