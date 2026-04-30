import PatientProfilePage from '@/components/modules/patients/PatientProfilePage'

export default async function ReceptionistPatientProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // PatientProfileTabs already hides Medical Records + Prescriptions for receptionist role via useRole()
  return <PatientProfilePage patientId={id} />
}
