'use client'

import React, { useState, useEffect } from 'react'
import { differenceInYears, format } from 'date-fns'
import { AlertCircle, Phone, Mail, MapPin, Briefcase, Edit2, User } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import PatientProfileTabs from '@/components/modules/patients/PatientProfileTabs'
import EmergencyProfileModal from '@/components/modules/patients/EmergencyProfileModal'
import { supabase } from '@/lib/supabase/client'
import type { PatientFullProfile } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface PatientProfilePageProps {
  patientId: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function PatientProfilePage({ patientId }: PatientProfilePageProps) {
  const [fullProfile, setFullProfile] = useState<PatientFullProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [emergencyOpen, setEmergencyOpen] = useState(false)

  async function loadProfile() {
    setLoading(true)
    const { data, error } = await supabase.rpc('get_patient_full_profile', {
      patient_uuid: patientId,
    })
    if (!error && data) setFullProfile(data as PatientFullProfile)
    setLoading(false)
  }

  useEffect(() => { loadProfile() }, [patientId])

  if (loading) {
    return (
      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
        <div className="h-96 rounded-xl bg-muted animate-pulse" />
      </div>
    )
  }

  if (!fullProfile) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <AlertCircle className="h-10 w-10 mb-3" />
        <p>Patient profile not found.</p>
      </div>
    )
  }

  const { patient, profile, emergency } = fullProfile
  const age = patient.date_of_birth
    ? differenceInYears(new Date(), new Date(patient.date_of_birth))
    : null

  const STATUS_CLASS: Record<string, string> = {
    active:   'bg-green-400/10 text-green-400 border-green-400/20',
    inactive: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
    deceased: 'bg-muted text-muted-foreground border-border',
  }

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
      {/* ── Left Column ──────────────────────────────────────────────────── */}
      <div className="space-y-4">
        {/* Identity Card */}
        <Card className="p-5 space-y-4">
          <div className="flex flex-col items-center text-center gap-3">
            <Avatar size="lg" className="h-16 w-16 text-xl">
              <AvatarImage src={profile.avatar_url ?? ''} />
              <AvatarFallback>{profile.full_name?.charAt(0) ?? <User />}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-lg font-bold leading-tight">{profile.full_name}</h2>
              <p className="text-sm text-muted-foreground capitalize">
                {age != null ? `${age} yrs · ` : ''}{patient.gender ?? 'Unknown'}
              </p>
            </div>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border capitalize ${STATUS_CLASS[patient.status]}`}>
              {patient.status}
            </span>
          </div>

          <div className="space-y-2 text-sm border-t border-border pt-4">
            {profile.email && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{profile.email}</span>
              </div>
            )}
            {profile.phone && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{profile.phone}</span>
              </div>
            )}
            {patient.address && (
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                <span>{patient.address}</span>
              </div>
            )}
            {patient.occupation && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Briefcase className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{patient.occupation}</span>
              </div>
            )}
          </div>
        </Card>

        {/* Emergency Profile Card */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <h3 className="text-sm font-semibold">Emergency Profile</h3>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => setEmergencyOpen(true)} title="Edit Emergency Profile">
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {emergency ? (
            <div className="space-y-3 text-sm">
              {emergency.blood_group && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Blood Group</p>
                  <span className="font-bold text-base text-destructive">{emergency.blood_group}</span>
                </div>
              )}
              {emergency.allergies?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1.5">Allergies</p>
                  <div className="flex flex-wrap gap-1">
                    {emergency.allergies.map((a) => (
                      <span key={a} className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {emergency.critical_conditions?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1.5">Critical Conditions</p>
                  <div className="flex flex-wrap gap-1">
                    {emergency.critical_conditions.map((c) => (
                      <span key={c} className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-amber-400/10 text-amber-400 border border-amber-400/20">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {emergency.emergency_contact_name && (
                <div className="border-t border-border pt-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Emergency Contact</p>
                  <p className="font-medium">{emergency.emergency_contact_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {emergency.emergency_contact_relation} · {emergency.emergency_contact_phone}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No emergency profile set.</p>
          )}
        </Card>
      </div>

      {/* ── Right Column ─────────────────────────────────────────────────── */}
      <div>
        <PatientProfileTabs patientId={patientId} fullProfile={fullProfile} />
      </div>

      {/* Emergency Profile Modal */}
      <EmergencyProfileModal
        open={emergencyOpen}
        onOpenChange={setEmergencyOpen}
        patientId={patientId}
        onSuccess={loadProfile}
      />
    </div>
  )
}
