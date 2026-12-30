import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  continuarRp,
  fetchNumeracion,
  fetchVentasPendientes,
  resolverVenta,
} from '../api/cambioApi'

const VENTAS = ['importacion', 'ventas-pendientes'] as const
const NUMERACION = ['importacion', 'rp'] as const

export const useVentasPendientes = (page: number) =>
  useQuery({
    queryKey: [...VENTAS, page],
    queryFn: () => fetchVentasPendientes(page),
    placeholderData: keepPreviousData,
  })

export function useResolverVenta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ venta, pieza }: { venta: string; pieza: string | null }) =>
      resolverVenta(venta, pieza),
    onSettled: () => queryClient.invalidateQueries({ queryKey: VENTAS }),
  })
}

export const useNumeracion = () =>
  useQuery({ queryKey: NUMERACION, queryFn: async () => (await fetchNumeracion()).data })

export function useContinuarRp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: continuarRp,
    onSuccess: ({ data }) => {
      queryClient.setQueryData(NUMERACION, data)
    },
  })
}
