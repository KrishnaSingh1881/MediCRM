import PatientProfilePage from '@/components/modules/patients/PatientProfilePage'

export default function AdminPatientProfilePage({ params }: { params: { id: string } }) {
  return <PatientProfilePage patientId={params.id} />
}
