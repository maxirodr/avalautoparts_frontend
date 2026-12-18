import { createContext, use } from 'react'
import type { Permission, SessionState } from './permission'

export const PermissionsContext = createContext<SessionState>({ status: 'loading' })

export function useSessionState(): SessionState {
  return use(PermissionsContext)
}

/** `true` solo si hay sesión y el usuario tiene el permiso. */
export function useCan(permission: Permission): boolean {
  const session = useSessionState()
  return session.status === 'authenticated' && session.permissions.has(permission)
}
