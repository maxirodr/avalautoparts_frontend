import { useQueryClient } from '@tanstack/react-query'
import { CLAVE_DEPOSITO } from '../deposito/useRecibir'
import { claveDelRemito, CLAVE_REMITOS, type Remito } from './remitosApi'

/** Lo que el servidor devuelve tras cada paso es el remito entero: se muestra ese y las listas se piden de nuevo. */
export function useRemitoActualizado() {
  const queryClient = useQueryClient()
  return (remito: Remito) => {
    queryClient.setQueryData(claveDelRemito(remito.uuid), remito)
    void queryClient.invalidateQueries({ queryKey: [...CLAVE_REMITOS, 'lista'] })
    void queryClient.invalidateQueries({ queryKey: [...CLAVE_REMITOS, 'para-mover'] })
    void queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
    void queryClient.invalidateQueries({ queryKey: ['stock', 'faltantes'] })
  }
}
