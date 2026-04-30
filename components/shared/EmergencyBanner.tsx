'use client'

import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmergencyBannerProps {
  allergies?: string[]
  bloodGroup?: string | null
  critical_conditions?: string[]
  className?: string
}

/**
 * Compact allergy / critical-condition warning banner.
 * Shown whenever a patient has known allergies, so doctors are alerted
 * before prescribing medicines.
 */
export default function EmergencyBanner({ allergies = [], bloodGroup, critical_conditions = [], className }: EmergencyBannerProps) {
  if (allergies.length === 0 && !bloodGroup && critical_conditions.length === 0) return null

  return (
    <div className={cn(
      'rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 flex items-start gap-3',
      className
    )}>
      <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
      <div className="space-y-1 text-sm flex-1">
        {bloodGroup && (
          <p className="font-semibold text-destructive">
            Blood Group: <span className="font-bold text-base">{bloodGroup}</span>
          </p>
        )}
        {allergies.length > 0 && (
          <div>
            <span className="font-semibold text-destructive">⚠ Known Allergies: </span>
            <span className="text-foreground">{allergies.join(', ')}</span>
          </div>
        )}
        {critical_conditions.length > 0 && (
          <div>
            <span className="font-semibold text-destructive">Critical Conditions: </span>
            <span className="text-foreground">{critical_conditions.join(', ')}</span>
          </div>
        )}
      </div>
    </div>
  )
}
