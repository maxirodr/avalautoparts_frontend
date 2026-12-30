import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  confirmarCorrida,
  fetchCorrida,
  fetchCorridas,
  fetchFilas,
  fetchTipos,
  subirPlanilla,
  type DetalleDeLaCorrida,
  type FiltroDeFilas,
} from '../api/corridasApi'

const RAIZ = ['importacion'] as const
const claveDeLaCorrida = (uuid: string) => [...RAIZ, 'corrida', uuid] as const

export const useTipos = () =>
  useQuery({
    queryKey: [...RAIZ, 'tipos'],
    queryFn: async () => (await fetchTipos()).data,
  })

export const useCorridas = (page: number) =>
  useQuery({
    queryKey: [...RAIZ, 'corridas', page],
    queryFn: () => fetchCorridas(page),
    placeholderData: keepPreviousData,
  })

export const useCorrida = (uuid: string) =>
  useQuery({
    queryKey: claveDeLaCorrida(uuid),
    queryFn: async () => (await fetchCorrida(uuid)).data,
  })

export const useFilas = (uuid: string, estado: FiltroDeFilas | null, page: number) =>
  useQuery({
    queryKey: [...claveDeLaCorrida(uuid), 'filas', estado, page],
    queryFn: () => fetchFilas(uuid, { estado, page }),
    placeholderData: keepPreviousData,
  })

/** Lo que devuelve el servidor queda como la corrida vigente, y el registro se vuelve a pedir. */
function useGuardarCorrida() {
  const queryClient = useQueryClient()
  return (corrida: DetalleDeLaCorrida) => {
    queryClient.setQueryData(claveDeLaCorrida(corrida.uuid), corrida)
    void queryClient.invalidateQueries({ queryKey: [...RAIZ, 'corridas'] })
  }
}

export function useSubirPlanilla() {
  const guardar = useGuardarCorrida()
  return useMutation({
    mutationFn: subirPlanilla,
    onSuccess: ({ data }) => {
      guardar(data)
    },
  })
}

export function useConfirmarCorrida(uuid: string) {
  const guardar = useGuardarCorrida()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => confirmarCorrida(uuid),
    onSuccess: ({ data }) => {
      guardar(data)
      void queryClient.invalidateQueries({ queryKey: [...claveDeLaCorrida(uuid), 'filas'] })
    },
  })
}
