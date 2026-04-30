'use client'

import PrescriptionForm from '@/components/modules/prescriptions/PrescriptionForm'
import { useRouter } from 'next/navigation'

export default function NewPrescriptionPage() {
  const router = useRouter()

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New Prescription</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search for a patient, add medicines, and submit.
        </p>
      </div>
      <PrescriptionForm
        onSuccess={(id) => {
          router.push(`/doctor/prescriptions`)
        }}
      />
    </div>
  )
}
