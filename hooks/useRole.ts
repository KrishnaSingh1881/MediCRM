'use client'

import { useUser } from './useUser'
import { USER_ROLE } from '@/lib/constants'

/**
 * Hook to provide role-based access helpers.
 * 
 * Uses the profile fetched by useUser() to determine the current user's role.
 */
export function useRole() {
  const { profile, loading } = useUser()
  
  const role = profile?.role

  return {
    role,
    isAdmin: role === USER_ROLE.admin,
    isDoctor: role === USER_ROLE.doctor,
    isReceptionist: role === USER_ROLE.receptionist,
    isPatient: role === USER_ROLE.patient,
    loading
  }
}
