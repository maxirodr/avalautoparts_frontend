import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchCompras,
  fetchObleas,
  fetchParaPegar,
  fetchResumen,
  type FiltrosDeObleas,
} from '../api/obleasApi'
import { TRAMITES_KEY } from '../hooks/useTramites'

const OBLEAS = [...TRAMITES_KEY, 'obleas'] as const

export const useResumenDeObleas = () =>
  useQuery({
    queryKey: [...OBLEAS, 'resumen'],
    queryFn: async () => (await fetchResumen()).data,
  })
export const useObleas = (filtros: FiltrosDeObleas, page: number) =>
  useQuery({
    queryKey: [...OBLEAS, 'listado', filtros, page],
    queryFn: () => fetchObleas(filtros, page),
    placeholderData: keepPreviousData,
  })
export const useParaPegar = (page: number) =>
  useQuery({
    queryKey: [...OBLEAS, 'para-pegar', page],
    queryFn: () => fetchParaPegar(page),
    placeholderData: keepPreviousData,
  })
export const useCompras = (page: number) =>
  useQuery({
    queryKey: [...OBLEAS, 'compras', page],
    queryFn: () => fetchCompras(page),
    placeholderData: keepPreviousData,
  })
