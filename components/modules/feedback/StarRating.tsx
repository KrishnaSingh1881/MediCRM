'use client'

import React, { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  readonly?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_MAP = { sm: 16, md: 24, lg: 32 }

const RATING_LABEL: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
}

export default function StarRating({ value, onChange, readonly = false, size = 'md', className }: StarRatingProps) {
  const [hovered, setHovered] = useState(0)
  const starSize = SIZE_MAP[size]
  const active   = hovered || value

  return (
    <div className={cn('inline-flex flex-col items-start gap-1.5', className)}>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => !readonly && onChange?.(star)}
            onMouseEnter={() => !readonly && setHovered(star)}
            onMouseLeave={() => !readonly && setHovered(0)}
            className={cn(
              'transition-transform duration-100',
              !readonly && 'hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded',
              readonly && 'cursor-default'
            )}
            aria-label={`Rate ${star} out of 5`}
          >
            <Star
              size={starSize}
              className={cn(
                'transition-colors duration-100',
                star <= active
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-none text-muted-foreground/40'
              )}
            />
          </button>
        ))}
      </div>
      {!readonly && active > 0 && (
        <p className="text-xs font-medium text-amber-500 animate-in fade-in duration-150">
          {RATING_LABEL[active]}
        </p>
      )}
    </div>
  )
}
