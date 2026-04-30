'use client'

import React from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

type Trend = 'up' | 'down' | 'flat'

interface StatCardProps {
  label: string
  value: string | number
  /** Optional sub-label below value */
  sub?: string
  trend?: Trend
  /** Percentage or absolute change string, e.g. '+12%' or '↑ 3' */
  trendValue?: string
  /** Lucide icon component */
  icon?: React.ElementType
  accentColor?: string   // e.g. 'text-green-400' or 'text-primary'
  className?: string
  loading?: boolean
}

const TREND_ICON: Record<Trend, React.ElementType> = {
  up:   TrendingUp,
  down: TrendingDown,
  flat: Minus,
}
const TREND_COLOR: Record<Trend, string> = {
  up:   'text-green-400',
  down: 'text-destructive',
  flat: 'text-muted-foreground',
}

export default function StatCard({
  label, value, sub, trend, trendValue, icon: Icon, accentColor, className, loading,
}: StatCardProps) {
  const TrendIcon = trend ? TREND_ICON[trend] : null

  return (
    <div className={cn(
      'relative rounded-xl border border-border bg-card p-5 overflow-hidden transition-shadow hover:shadow-md',
      className
    )}>
      {/* Background accent glow */}
      {accentColor && (
        <div className={cn('absolute -top-4 -right-4 w-24 h-24 rounded-full opacity-10 blur-2xl', accentColor.replace('text-', 'bg-'))} />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide truncate">{label}</p>
          {loading ? (
            <div className="h-8 w-24 rounded-md bg-muted animate-pulse mt-1" />
          ) : (
            <p className={cn('text-3xl font-bold leading-none tracking-tight', accentColor ?? 'text-foreground')}>
              {value}
            </p>
          )}
          {sub && !loading && <p className="text-xs text-muted-foreground">{sub}</p>}
          {trend && trendValue && !loading && (
            <div className={cn('flex items-center gap-1 text-xs font-medium', TREND_COLOR[trend])}>
              {TrendIcon && <TrendIcon className="h-3.5 w-3.5" />}
              <span>{trendValue} vs last month</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn('rounded-lg p-2.5 shrink-0', accentColor ? accentColor.replace('text-', 'bg-') + '/10' : 'bg-muted')}>
            <Icon className={cn('h-5 w-5', accentColor ?? 'text-muted-foreground')} />
          </div>
        )}
      </div>
    </div>
  )
}
