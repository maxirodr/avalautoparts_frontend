import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { RUTA_ENTRAR, type EstadoDeEntrada } from './navegacionDeSesion'

/** Sin sesión (nunca la hubo o venció con un 401) manda a entrar y recuerda a dónde iba. */
export function RequireSession({ children }: { children: ReactNode }) {
  const session = useSessionState()
  const location = useLocation()

  if (session.status === 'loading') return <LoadingState label="Abriendo tu sesión…" />
  if (session.status === 'anonymous') {
    const state: EstadoDeEntrada = { desde: `${location.pathname}${location.search}` }
    return <Navigate to={RUTA_ENTRAR} replace state={state} />
  }
  return children
}
