import PatientProfilePage from '@/components/modules/patients/PatientProfilePage'

export default function ReceptionistPatientProfilePage({ params }: { params: { id: string } }) {
  // PatientProfileTabs already hides Medical Records + Prescriptions for receptionist role via useRole()
  return <PatientProfilePage patientId={params.id} />
}
