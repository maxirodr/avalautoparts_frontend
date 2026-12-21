import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchAvisos,
  fetchResumenDeAvisos,
  marcarLeido,
  marcarTodosLeidos,
  type ResumenDeAvisos,
} from '../api/avisosApi'

const avisosQueryKey = ['avisos'] as const
const resumenQueryKey = [...avisosQueryKey, 'resumen'] as const
const listadoQueryKey = [...avisosQueryKey, 'listado'] as const
const CADA_CUANTO_MS = 30_000

/** Lo que muestra la campana: se pregunta cada 30 s y, si no cambió nada, el servidor lo dice (304). */
export function useResumenDeAvisos() {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: resumenQueryKey,
    queryFn: ({ signal }) =>
      fetchResumenDeAvisos(queryClient.getQueryData<ResumenDeAvisos>(resumenQueryKey), signal),
    refetchInterval: CADA_CUANTO_MS,
    select: ({ data }) => data,
  })
}

export function useBandeja(soloSinLeer: boolean, page: number) {
  return useQuery({
    queryKey: [...listadoQueryKey, soloSinLeer, page],
    queryFn: () => fetchAvisos(soloSinLeer, page),
    placeholderData: keepPreviousData,
  })
}

function useAlLeer() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: avisosQueryKey })
}

export function useMarcarLeido() {
  const alLeer = useAlLeer()
  return useMutation({ mutationFn: marcarLeido, onSuccess: alLeer })
}

export function useMarcarTodosLeidos() {
  const alLeer = useAlLeer()
  return useMutation({ mutationFn: marcarTodosLeidos, onSuccess: alLeer })
}
