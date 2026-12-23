import { useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { NetworkError } from '@/shared/api/apiErrors'
import { useDraftOwner } from '@/shared/forms/draftRef'
import { traerConRespaldo } from '@/shared/offline/respaldo'
import {
  buscarVehiculos,
  fetchEsperados,
  fetchPiezasEsperadas,
  vehiculoEsperadoSchema,
  type PiezaEsperada,
  type Vehiculo,
} from '../api/predioApi'
import { buscarEntreEsperados } from './buscarSinSenal'

const REFRESCO_MS = 15 * 60_000

const traerEsperados = (userId: string) =>
  traerConRespaldo({
    userId,
    clave: 'vehiculos-esperados',
    schema: z.array(vehiculoEsperadoSchema),
    traer: async () => (await fetchEsperados()).data,
  })

/** Deja en el celular los que están por llegar, para poder recibirlos sin señal. */
export function useGuardarEsperados(): void {
  const userId = useDraftOwner()
  useQuery({
    queryKey: ['predio', 'esperados', userId],
    queryFn: () => traerEsperados(userId ?? ''),
    enabled: userId !== null,
    staleTime: REFRESCO_MS,
    refetchInterval: REFRESCO_MS,
  })
}

export interface ResultadoDeBusqueda {
  buscado: string
  vehiculos: Vehiculo[]
  sinSenal: boolean
}

export function useBuscarVehiculo() {
  const userId = useDraftOwner() ?? ''
  return useMutation({
    mutationFn: async (buscado: string): Promise<ResultadoDeBusqueda> => {
      try {
        return { buscado, vehiculos: (await buscarVehiculos(buscado)).data, sinSenal: false }
      } catch (error: unknown) {
        if (!(error instanceof NetworkError)) throw error
        const { datos } = await traerEsperados(userId).catch(() => ({ datos: [] }))
        return { buscado, vehiculos: buscarEntreEsperados(datos, buscado), sinSenal: true }
      }
    },
  })
}

/** Las piezas que la pantalla da por presentes; sin señal, las guardadas con el vehículo. */
export function usePiezasEsperadas(casoUuid: string | null) {
  const userId = useDraftOwner() ?? ''
  return useQuery({
    queryKey: ['predio', 'piezas-esperadas', userId, casoUuid],
    enabled: casoUuid !== null,
    queryFn: async (): Promise<PiezaEsperada[]> => {
      const uuid = casoUuid ?? ''
      try {
        return (await fetchPiezasEsperadas(uuid)).data
      } catch (error: unknown) {
        if (!(error instanceof NetworkError)) throw error
        const { datos } = await traerEsperados(userId)
        const guardado = datos.find((vehiculo) => vehiculo.uuid === uuid)
        if (guardado === undefined) throw error
        return guardado.piezas
      }
    },
  })
}
