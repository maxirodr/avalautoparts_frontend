import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import {
  fetchAvisosDeCompania,
  fetchEnviosDeCompania,
  guardarAvisosDeCompania,
} from '../api/avisosApi'
import { fetchCompanias } from '../api/companiasApi'
import { casosQueryKey } from '../useCasos'

const companiasKey = [...casosQueryKey, 'companias'] as const
const avisosKey = (compania: number) => [...companiasKey, 'avisos', compania] as const

export function useCompanias(buscar: string, page: number) {
  return useQuery({
    queryKey: [...companiasKey, 'lista', buscar, page],
    queryFn: () => fetchCompanias({ buscar, page }),
    placeholderData: keepPreviousData,
  })
}

/** Compañía o tramitador: cualquiera de los dos cambia la lista, la ficha y la grilla de avisos. */
export function useCambiarCompanias<TCambio, TParte>(
  cambiar: (cambio: TCambio) => Promise<ApiSuccess<TParte>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: companiasKey }),
  })
}

export function useAvisosDeCompania(compania: number) {
  return useQuery({
    queryKey: avisosKey(compania),
    queryFn: async () => (await fetchAvisosDeCompania(compania)).data,
  })
}

export function useGuardarAvisosDeCompania(compania: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tramitadores: { id: number; avisos: string[] }[]) =>
      guardarAvisosDeCompania(compania, tramitadores),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: avisosKey(compania) }),
  })
}

export function useEnviosDeCompania(compania: number, page: number) {
  return useQuery({
    queryKey: [...companiasKey, 'envios', compania, page],
    queryFn: () => fetchEnviosDeCompania(compania, page),
    placeholderData: keepPreviousData,
  })
}
