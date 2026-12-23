import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { inicioQueryKey } from '../inicio/inicioApi'
import {
  configurarTipo,
  fetchAutorizacion,
  fetchAutorizaciones,
  fetchTipos,
  resolverAutorizacion,
  type Bandeja,
  type Respuesta,
} from './autorizacionesApi'

const autorizacionesQueryKey = ['identidad', 'autorizaciones'] as const
const tiposQueryKey = ['identidad', 'autorizaciones-tipos'] as const

export const useAutorizaciones = (bandeja: Bandeja, pagina: number) =>
  useQuery({
    queryKey: [...autorizacionesQueryKey, bandeja, pagina],
    queryFn: ({ signal }) => fetchAutorizaciones(bandeja, pagina, signal),
    placeholderData: keepPreviousData,
  })

export const useAutorizacion = (uuid: string) =>
  useQuery({
    queryKey: [...autorizacionesQueryKey, 'una', uuid],
    queryFn: async () => (await fetchAutorizacion(uuid)).data,
  })

export function useResolver(uuid: string) {
  const queryClient = useQueryClient()
  const refrescar = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: autorizacionesQueryKey }),
      queryClient.invalidateQueries({ queryKey: inicioQueryKey }),
    ])
  return useMutation({
    mutationFn: ({ respuesta, motivo }: { respuesta: Respuesta; motivo: string }) =>
      resolverAutorizacion(uuid, respuesta, motivo),
    // También si falla: puede que otra persona ya lo haya resuelto. Sin esperarlo: si la lista
    // nueva llega antes, el pedido desaparece de la tabla y su aviso de «hecho» se perdía.
    onSettled: () => {
      void refrescar()
    },
  })
}

export const useTipos = () =>
  useQuery({ queryKey: tiposQueryKey, queryFn: async () => (await fetchTipos()).data })

export function useConfigurarTipo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tipo, requiere }: { tipo: string; requiere: boolean }) =>
      configurarTipo(tipo, requiere),
    onSuccess: ({ data }) => {
      queryClient.setQueryData(tiposQueryKey, data)
    },
  })
}
