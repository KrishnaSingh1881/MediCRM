import PatientsListPage from '@/components/modules/patients/PatientsListPage'

export default function AdminPatientsPage() {
  return <PatientsListPage basePath="/dashboard/admin/patients" canAdd />
}
