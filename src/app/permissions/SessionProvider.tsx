import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { onSessionExpired } from '@/shared/api/sessionEvents'
import { PermissionsContext } from './PermissionsContext'
import type { Permission, SessionState } from './permission'
import { SessionActionsContext, type SessionActions } from './SessionActionsContext'

interface SessionProviderProps {
  children: ReactNode
  initialState?: SessionState
}

/**
 * Dueño del estado de sesión. El módulo Identidad llama a `signIn(permisos)` tras
 * leer el usuario autenticado; un 401 de cualquier request la cierra sola.
 */
export function SessionProvider({
  children,
  initialState = { status: 'anonymous' },
}: SessionProviderProps) {
  const [session, setSession] = useState<SessionState>(initialState)

  useEffect(
    () =>
      onSessionExpired((motivo) => {
        // Varios pedidos pueden fallar juntos: vale lo que explicó el primero.
        setSession((actual) =>
          actual.status === 'anonymous' && motivo === null
            ? actual
            : { status: 'anonymous', motivo },
        )
      }),
    [],
  )

  const actions = useMemo<SessionActions>(
    () => ({
      signIn: (permissions: readonly Permission[]) => {
        setSession({ status: 'authenticated', permissions: new Set(permissions) })
      },
      signOut: () => {
        setSession({ status: 'anonymous' })
      },
    }),
    [],
  )

  return (
    <SessionActionsContext value={actions}>
      <PermissionsContext value={session}>{children}</PermissionsContext>
    </SessionActionsContext>
  )
}
