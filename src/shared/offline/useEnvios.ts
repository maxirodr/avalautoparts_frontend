import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useDraftOwner } from '@/shared/forms/draftRef'
import { alCambiarLaCola, enviosDe, sinEnviar } from './cola'
import { enviarPendientes } from './emisor'
import type { Envio } from './base'

const REVISION_MS = 5_000
const enviosKey = (userId: string | null) => ['envios-locales', userId] as const
const NINGUNO: readonly Envio[] = []

/** Lo que esta persona cargó en este equipo y todavía no salió (con lo que está en curso). */
export function useEnvios(): readonly Envio[] {
  const userId = useDraftOwner()
  const queryClient = useQueryClient()
  const { data } = useQuery({
    queryKey: enviosKey(userId),
    queryFn: () => (userId === null ? [] : enviosDe(userId)),
    enabled: userId !== null,
    networkMode: 'always',
    staleTime: Infinity,
  })
  useEffect(
    () =>
      alCambiarLaCola(() => void queryClient.invalidateQueries({ queryKey: enviosKey(userId) })),
    [queryClient, userId],
  )
  return data ?? NINGUNO
}

export const useSinEnviar = () => sinEnviar(useEnvios())

/**
 * El que manda: al cargar algo, al volver la señal, al volver a la app y cada tanto mientras
 * quede algo. Va montado una sola vez, en la barra de arriba.
 */
export function useEmisor(): void {
  const userId = useDraftOwner()
  const queryClient = useQueryClient()
  const hayPendientes = useSinEnviar().some(({ estado }) => estado === 'pendiente')

  useEffect(() => {
    if (userId === null || !hayPendientes) return undefined
    const mandar = (yaMismo: boolean) => {
      void enviarPendientes(userId, yaMismo)
        .then((enviados) =>
          enviados === 0 ? undefined : queryClient.invalidateQueries({ queryKey: ['predio'] }),
        )
        .catch((error: unknown) => {
          console.warn('No se pudo revisar lo que falta enviar.', error)
        })
    }
    const conSenal = () => {
      mandar(true)
    }
    const alVolver = () => {
      if (document.visibilityState === 'visible') mandar(true)
    }
    mandar(false)
    const reloj = window.setInterval(() => {
      mandar(false)
    }, REVISION_MS)
    window.addEventListener('online', conSenal)
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.clearInterval(reloj)
      window.removeEventListener('online', conSenal)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [userId, hayPendientes, queryClient])
}
