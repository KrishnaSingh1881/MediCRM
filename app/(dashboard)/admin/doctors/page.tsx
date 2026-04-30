'use client'

import React, { useState, useEffect } from 'react'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import DoctorCard from '@/components/modules/doctors/DoctorCard'
import AddDoctorModal from '@/components/modules/doctors/AddDoctorModal'
import { supabase } from '@/lib/supabase/client'
import type { DoctorWithProfile } from '@/types'

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)

  async function loadDoctors() {
    setLoading(true)
    const { data } = await supabase
      .from('doctors')
      .select('*, profile:profiles(*)')
      .order('created_at', { ascending: false })
    setDoctors((data as DoctorWithProfile[]) ?? [])
    setLoading(false)
  }

  useEffect(() => { loadDoctors() }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Doctors</h1>
          <p className="text-sm text-muted-foreground mt-1">{doctors.length} registered doctors</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add Doctor
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground">No doctors added yet.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              profileBasePath="/dashboard/admin/doctors"
            />
          ))}
        </div>
      )}

      <AddDoctorModal open={addOpen} onOpenChange={setAddOpen} onSuccess={loadDoctors} />
    </div>
  )
}
