import { useMutation, useQueryClient } from '@tanstack/react-query'
import { recibirPiezas } from './depositoApi'

export const CLAVE_DEPOSITO = ['stock', 'deposito'] as const

/** Recibir en el depósito lo marcado; al volver, las listas se piden de nuevo. */
export function useRecibir(deposito: string, alRecibir: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (piezas: readonly string[]) => recibirPiezas(deposito, piezas),
    onSuccess: async () => {
      alRecibir()
      await queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
    },
  })
}
