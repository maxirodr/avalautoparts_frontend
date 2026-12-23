import { useQuery } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { useSessionActions } from '@/app/permissions/SessionActionsContext'
import { DraftOwnerContext } from '@/shared/forms/draftRef'
import { ErrorState } from '@/shared/ui/states/ErrorState'
import { PerfilContext } from './PerfilContext'
import { recordarPerfil } from './perfilDelEquipo'
import { perfilQueryOptions } from './perfilQuery'

/**
 * Arranque de la sesión: pide `identidad/me` al abrir la app. Con sesión, `signIn(permisos)`;
 * un 401 la deja anónima (lo resuelve `apiRequest`). Mientras no hay sesión no vuelve a preguntar.
 */
export function IdentidadSession({ children }: { children: ReactNode }) {
  const session = useSessionState()
  const { signIn } = useSessionActions()
  const perfilQuery = useQuery({ ...perfilQueryOptions, enabled: session.status !== 'anonymous' })
  const { data: perfil, dataUpdatedAt } = perfilQuery

  useEffect(() => {
    if (perfil === undefined) return
    recordarPerfil(perfil)
    signIn(perfil.permisos)
  }, [perfil, dataUpdatedAt, signIn])

  if (session.status === 'loading' && perfilQuery.isError) {
    return (
      <ErrorState
        message={perfilQuery.error.message}
        onRetry={() => {
          void perfilQuery.refetch()
        }}
      />
    )
  }

  const perfilActivo = session.status === 'authenticated' ? (perfil ?? null) : null
  return (
    <PerfilContext value={perfilActivo}>
      <DraftOwnerContext value={perfilActivo?.uuid ?? null}>{children}</DraftOwnerContext>
    </PerfilContext>
  )
}
