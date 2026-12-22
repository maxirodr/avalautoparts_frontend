import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import {
  fetchExpediente,
  fetchExpedientes,
  fetchPendientes,
  type Expediente,
} from './api/casos08Api'

const casos08Key = ['casos08'] as const
const expedienteKey = (caso: string) => [...casos08Key, 'expediente', caso] as const
const listadosKey = [...casos08Key, 'listados'] as const

export function useExpedientes(pendiente: string, page: number) {
  return useQuery({
    queryKey: [...listadosKey, pendiente, page],
    queryFn: () => fetchExpedientes(pendiente, page),
    placeholderData: keepPreviousData,
  })
}

export function usePendientes() {
  return useQuery({
    queryKey: [...listadosKey, 'pendientes'],
    queryFn: async () => (await fetchPendientes()).data,
  })
}

export function useExpediente(caso: string) {
  return useQuery({
    queryKey: expedienteKey(caso),
    queryFn: async () => (await fetchExpediente(caso)).data,
  })
}

/** Lo que se registra devuelve el expediente como quedó: se muestra ese y se vuelven a pedir los listados. */
export function useRegistrar<TCambio>(
  caso: string,
  registrar: (cambio: TCambio) => Promise<ApiSuccess<Expediente>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: registrar,
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(expedienteKey(caso), data)
      await queryClient.invalidateQueries({ queryKey: listadosKey })
    },
  })
}
