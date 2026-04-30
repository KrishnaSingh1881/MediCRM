import PatientProfilePage from '@/components/modules/patients/PatientProfilePage'

export default async function DoctorPatientProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PatientProfilePage patientId={id} />
}
