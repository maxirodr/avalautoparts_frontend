import { createContext, use } from 'react'
import type { Permission } from './permission'

export interface SessionActions {
  signIn: (permissions: readonly Permission[]) => void
  signOut: () => void
}

export const SessionActionsContext = createContext<SessionActions | null>(null)

export function useSessionActions(): SessionActions {
  const actions = use(SessionActionsContext)
  if (actions === null) throw new Error('useSessionActions requiere <SessionProvider>.')
  return actions
}
