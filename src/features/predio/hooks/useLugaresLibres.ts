import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useDraftOwner } from '@/shared/forms/draftRef'
import { traerConRespaldo } from '@/shared/offline/respaldo'
import { fetchLugaresLibres, predioLibreSchema } from '../api/predioApi'

/** Los lugares libres de cada sector; sin señal, los últimos que se vieron. */
export function useLugaresLibres() {
  const userId = useDraftOwner() ?? ''
  return useQuery({
    queryKey: ['predio', 'lugares-libres', userId],
    queryFn: () =>
      traerConRespaldo({
        userId,
        clave: 'lugares-libres',
        schema: z.array(predioLibreSchema),
        traer: async () => (await fetchLugaresLibres()).data,
      }),
  })
}
