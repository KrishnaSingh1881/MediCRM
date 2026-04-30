import PatientsListPage from '@/components/modules/patients/PatientsListPage'

export default function DoctorPatientsPage() {
  // RLS on the patients table ensures doctors only see their assigned patients
  return (
    <PatientsListPage
      basePath="/doctor/patients"
      canAdd={false}
    />
  )
}
