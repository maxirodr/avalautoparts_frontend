import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { useSessionActions } from '@/app/permissions/SessionActionsContext'
import { SessionExpiredError } from '@/shared/api/apiErrors'
import { uploadUserDrafts } from '@/shared/forms/draftServer'
import { logout } from '../api/identidadApi'
import { usePerfil } from './PerfilContext'
import { RUTA_ENTRAR, type EstadoDeEntrada } from './navegacionDeSesion'

/**
 * Cerrar sesión (ADR-006 §4): primero sube los borradores locales de esta persona y los borra
 * del navegador, después cierra la sesión en el servidor y deja el equipo limpio para el próximo.
 */
export function useLogout() {
  const perfil = usePerfil()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { signOut } = useSessionActions()

  return useMutation({
    mutationFn: async () => {
      const borradoresSinSubir = perfil === null ? 0 : await uploadUserDrafts(perfil.uuid)
      try {
        await logout()
      } catch (error: unknown) {
        // Si la sesión ya había vencido, no hay nada que cerrar en el servidor.
        if (!(error instanceof SessionExpiredError)) throw error
      }
      return borradoresSinSubir
    },
    onSuccess: async (borradoresSinSubir) => {
      const state: EstadoDeEntrada = { saliendo: true, borradoresSinSubir }
      await navigate(RUTA_ENTRAR, { replace: true, state })
      signOut()
      queryClient.clear()
    },
  })
}
