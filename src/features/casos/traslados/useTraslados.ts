import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import {
  fetchBatea,
  fetchBateas,
  fetchTransportes,
  fetchTraslados,
  fetchUbicaciones,
  fetchLugaresLibres,
  fetchVehiculosEnLogistica,
} from '../api/trasladosApi'
import { casosQueryKey } from '../useCasos'

const logisticaKey = [...casosQueryKey, 'logistica'] as const
const MAESTROS_MS = 5 * 60_000
const TODOS = 100

export function useUbicaciones() {
  return useQuery({
    queryKey: [...logisticaKey, 'ubicaciones'],
    queryFn: async () => (await fetchUbicaciones()).data,
    staleTime: MAESTROS_MS,
  })
}

/** El nombre de un lugar a partir de su uuid. */
export function useNombreDelLugar(): (uuid: string | null) => string {
  const { data } = useUbicaciones()
  const nombres = new Map((data ?? []).map(({ uuid, nombre }) => [uuid, nombre]))
  return (uuid) => (uuid === null ? 'Sin ubicar' : (nombres.get(uuid) ?? '…'))
}

export function useTransportesActivos() {
  return useQuery({
    queryKey: [...logisticaKey, 'transportes', 'activos'],
    queryFn: async () => (await fetchTransportes({ solo_activos: 1, per_page: TODOS })).items,
  })
}

export function useTransportes(buscar: string, page: number) {
  return useQuery({
    queryKey: [...logisticaKey, 'transportes', buscar, page],
    queryFn: () => fetchTransportes({ buscar, page }),
    placeholderData: keepPreviousData,
  })
}

export function useVehiculosEnLogistica(filtros: {
  buscar: string
  ubicacion: string
  page: number
}) {
  return useQuery({
    queryKey: [...logisticaKey, 'vehiculos', filtros],
    queryFn: () => fetchVehiculosEnLogistica(filtros),
    placeholderData: keepPreviousData,
  })
}

export function useTrasladosAbiertos(page: number) {
  return useQuery({
    queryKey: [...logisticaKey, 'traslados', page],
    queryFn: () => fetchTraslados(page),
    placeholderData: keepPreviousData,
  })
}

export function useBateas(todas: boolean, page: number) {
  return useQuery({
    queryKey: [...logisticaKey, 'bateas', todas, page],
    queryFn: () => fetchBateas(todas, page),
    placeholderData: keepPreviousData,
  })
}

export function useBatea(uuid: string) {
  return useQuery({
    queryKey: [...logisticaKey, 'batea', uuid],
    queryFn: async () => (await fetchBatea(uuid)).data,
  })
}

/** Mover un vehículo cambia su ficha, la bandeja y toda la logística: se vuelve a pedir lo que esté a la vista. */
export function useMover<TCambio, TParte>(mover: (cambio: TCambio) => Promise<ApiSuccess<TParte>>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: mover,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: casosQueryKey }),
  })
}

/** Lo que queda libre en cada predio (E1-CAS-16): lo da el predio. */
export function useLugaresLibres() {
  return useQuery({
    queryKey: [...logisticaKey, 'lugares-libres'],
    queryFn: async () => (await fetchLugaresLibres()).data,
  })
}
