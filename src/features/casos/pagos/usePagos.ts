import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import { fetchFacturas, fetchOrdenes, type FiltrosDeFacturas } from '../api/pagosApi'
import { casosQueryKey } from '../useCasos'

const pagosKey = [...casosQueryKey, 'pagos'] as const

export function useFacturas(filtros: FiltrosDeFacturas) {
  return useQuery({
    queryKey: [...pagosKey, 'facturas', filtros],
    queryFn: () => fetchFacturas(filtros),
    placeholderData: keepPreviousData,
  })
}

export function useOrdenesDePago(page: number) {
  return useQuery({
    queryKey: [...pagosKey, 'ordenes', page],
    queryFn: () => fetchOrdenes(page),
    placeholderData: keepPreviousData,
  })
}

/** Un pago cambia la factura, la orden y el estado de sus vehículos: se vuelve a pedir lo que esté a la vista. */
export function useGuardarPago<TCambio, TParte>(
  guardar: (cambio: TCambio) => Promise<ApiSuccess<TParte>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardar,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: casosQueryKey }),
  })
}
