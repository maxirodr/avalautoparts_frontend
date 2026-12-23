import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import {
  fetchBandeja,
  fetchPorDefinir,
  fetchReenvios,
  fetchTotales,
  type Cola,
} from '../api/bandejaApi'
import { fetchTramite, type Tramite } from '../api/tramitesApi'

/** Todo lo del módulo cuelga de acá: cualquier cambio en un trámite puede mover las bandejas. */
export const TRAMITES_KEY = ['tramites'] as const

export const useBandeja = (cola: Cola, buscar: string, page: number) =>
  useQuery({
    queryKey: [...TRAMITES_KEY, 'bandeja', cola, buscar, page],
    queryFn: () => fetchBandeja(cola, buscar, page),
    placeholderData: keepPreviousData,
  })

export const useTotales = () =>
  useQuery({
    queryKey: [...TRAMITES_KEY, 'totales'],
    queryFn: async () => (await fetchTotales()).data,
  })

export const usePorDefinir = () =>
  useQuery({
    queryKey: [...TRAMITES_KEY, 'por-definir'],
    queryFn: async () => (await fetchPorDefinir()).data,
  })

export const useReenvios = (page: number) =>
  useQuery({
    queryKey: [...TRAMITES_KEY, 'reenvios', page],
    queryFn: () => fetchReenvios(page),
    placeholderData: keepPreviousData,
  })

const claveDelTramite = (uuid: string) => [...TRAMITES_KEY, 'tramite', uuid] as const

export const useTramite = (uuid: string) =>
  useQuery({
    queryKey: claveDelTramite(uuid),
    queryFn: async () => (await fetchTramite(uuid)).data,
  })

/** Un cambio que devuelve el trámite entero: queda a la vista y se refrescan las bandejas. */
export function useCambiarTramite<TDatos>(
  cambiar: (datos: TDatos) => Promise<ApiSuccess<Tramite>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(claveDelTramite(data.uuid), data)
      await queryClient.invalidateQueries({ queryKey: TRAMITES_KEY })
    },
  })
}

/** Un cambio que no devuelve el trámite (una planilla, un papel): se vuelve a pedir todo. */
export function useCambiarYRefrescar<TDatos, TRespuesta>(
  cambiar: (datos: TDatos) => Promise<TRespuesta>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRAMITES_KEY }),
  })
}
