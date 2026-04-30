import PatientProfilePage from '@/components/modules/patients/PatientProfilePage'

export default function DoctorPatientProfilePage({ params }: { params: { id: string } }) {
  return <PatientProfilePage patientId={params.id} />
}
