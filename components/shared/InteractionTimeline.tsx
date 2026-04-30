'use client'

import React from 'react'
import { formatDistanceToNow } from 'date-fns'
import {
  Stethoscope, Phone, MessageSquare, Mail, Bell,
  ClipboardList, MessageSquareQuote, ReceiptIndianRupee, ArrowLeftRight, Footprints
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Interaction, InteractionType } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Config: icon + colour per interaction type
// ─────────────────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<
  InteractionType,
  { icon: React.ElementType; colour: string; bg: string }
> = {
  visit:        { icon: Stethoscope,           colour: 'text-primary',     bg: 'bg-primary/10' },
  prescription: { icon: ClipboardList,          colour: 'text-rose-400',    bg: 'bg-rose-400/10' },
  reminder:     { icon: Bell,                   colour: 'text-blue-400',    bg: 'bg-blue-400/10' },
  billing:      { icon: ReceiptIndianRupee,     colour: 'text-amber-400',   bg: 'bg-amber-400/10' },
  referral:     { icon: ArrowLeftRight,         colour: 'text-primary',     bg: 'bg-primary/10' },
  feedback:     { icon: MessageSquareQuote,     colour: 'text-destructive',  bg: 'bg-destructive/10' },
  call:         { icon: Phone,                  colour: 'text-green-400',   bg: 'bg-green-400/10' },
  sms:          { icon: MessageSquare,          colour: 'text-violet-400',  bg: 'bg-violet-400/10' },
  email:        { icon: Mail,                   colour: 'text-sky-400',     bg: 'bg-sky-400/10' },
}

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface InteractionWithTrigger extends Interaction {
  triggered_by_name?: string | null
}

interface InteractionTimelineProps {
  interactions: InteractionWithTrigger[]
  isLoading?: boolean
  emptyMessage?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function InteractionTimeline({
  interactions,
  isLoading = false,
  emptyMessage = 'No interactions recorded yet.',
}: InteractionTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-4 animate-pulse">
            <div className="w-9 h-9 rounded-full bg-muted flex-shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3 w-1/3 rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (interactions.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground text-sm">{emptyMessage}</div>
    )
  }

  return (
    <ol className="relative space-y-0">
      {interactions.map((item, idx) => {
        const cfg = TYPE_CONFIG[item.type] ?? {
          icon: Footprints,
          colour: 'text-muted-foreground',
          bg: 'bg-muted',
        }
        const Icon = cfg.icon
        const isLast = idx === interactions.length - 1

        return (
          <li key={item.id} className="flex gap-4 group">
            {/* Left: icon + connecting line */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center mt-0.5',
                  cfg.bg
                )}
              >
                <Icon className={cn('h-4 w-4', cfg.colour)} />
              </div>
              {!isLast && (
                <div className="w-px flex-1 min-h-[24px] bg-border mt-1 mb-1" />
              )}
            </div>

            {/* Right: content */}
            <div className={cn('flex-1 pb-5', isLast && 'pb-0')}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold leading-tight">{item.title}</p>
                <time className="text-[11px] text-muted-foreground whitespace-nowrap mt-0.5">
                  {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                </time>
              </div>
              {item.description && (
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
              )}
              {item.triggered_by_name && (
                <p className="text-[11px] text-muted-foreground/60 mt-1">
                  by {item.triggered_by_name}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
