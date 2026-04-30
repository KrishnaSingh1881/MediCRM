'use client'

import React from 'react'
import Link from 'next/link'
import { Stethoscope, Clock, DollarSign } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DoctorWithProfile } from '@/types'

interface DoctorCardProps {
  doctor: DoctorWithProfile
  profileBasePath: string
}

export default function DoctorCard({ doctor, profileBasePath }: DoctorCardProps) {
  return (
    <Card className="p-5 flex flex-col gap-4 hover:border-primary/40 transition-colors">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Avatar size="lg" className="h-14 w-14 flex-shrink-0">
          <AvatarImage src={doctor.profile?.avatar_url ?? ''} />
          <AvatarFallback className="text-lg font-bold">
            {doctor.profile?.full_name?.charAt(0) ?? 'D'}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm leading-tight truncate">
            Dr. {doctor.profile?.full_name}
          </h3>
          <p className="text-xs text-primary mt-0.5 flex items-center gap-1">
            <Stethoscope className="h-3 w-3" />
            {doctor.specialization}
          </p>
          <span className={cn(
            'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border mt-1.5',
            doctor.is_active
              ? 'bg-green-400/10 text-green-400 border-green-400/20'
              : 'bg-muted text-muted-foreground border-border'
          )}>
            {doctor.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3 w-3" />
          <span>{doctor.experience_years ?? 0} yrs exp</span>
        </div>
        <div className="flex items-center gap-1.5">
          <DollarSign className="h-3 w-3" />
          <span>₹{Number(doctor.consultation_fee).toFixed(0)} / visit</span>
        </div>
        {doctor.qualification && (
          <div className="col-span-2 truncate">
            {doctor.qualification}
          </div>
        )}
      </div>

      {/* CTA */}
      <Button asChild variant="outline" size="sm" className="w-full mt-auto">
        <Link href={`${profileBasePath}/${doctor.id}`}>View Profile</Link>
      </Button>
    </Card>
  )
}
