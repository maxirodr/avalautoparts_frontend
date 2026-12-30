import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { ForbiddenError } from '@/shared/api/apiErrors'
import { fetchDepositos, type Deposito } from '../depositos/depositosApi'

export const CLAVE_DEPOSITOS = ['stock', 'depositos'] as const

/**
 * El depósito donde se trabaja: el de la sesión si guarda autopartes; si no, el que se elija. Quien solo pega obleas
 * no ve la lista de depósitos (403): trabaja en el de su sesión.
 */
export function useDepositoDeTrabajo() {
  const perfil = usePerfil()
  const sesion = perfil?.sucursal ?? null
  const [elegido, setElegido] = useState<string | null>(null)
  const depositos = useQuery({
    queryKey: CLAVE_DEPOSITOS,
    queryFn: async () => (await fetchDepositos()).data,
  })
  const sinLista = depositos.error instanceof ForbiddenError
  const lista: readonly Deposito[] =
    depositos.data ?? (sinLista && sesion !== null ? [{ ...sesion, estanterias: [] }] : [])
  const porDefecto = lista.find(({ uuid }) => uuid === sesion?.uuid) ?? null
  const deposito = lista.find(({ uuid }) => uuid === elegido) ?? porDefecto
  return {
    depositos: lista,
    deposito,
    /** Se pregunta solo si la sesión no es un depósito. */
    hayQueElegir: porDefecto === null && lista.length > 0,
    elegir: setElegido,
    isPending: depositos.isPending,
    error: sinLista ? null : depositos.error,
    refetch: () => void depositos.refetch(),
  }
}
