import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchOpcionesDeSuscripcion,
  fetchSuscripcion,
  guardarSuscripcion,
  suscripcionQueryKey,
  type EleccionDeSuscripcion,
} from './suscripcionesApi'

export const useSuscripcion = (tipo: string) =>
  useQuery({
    queryKey: suscripcionQueryKey(tipo),
    queryFn: async () => (await fetchSuscripcion(tipo)).data,
  })

/** A quién se puede elegir: se pide recién al abrir la ventana. */
export const useOpcionesDeSuscripcion = (tipo: string) =>
  useQuery({
    queryKey: [...suscripcionQueryKey(tipo), 'opciones'],
    queryFn: async () => (await fetchOpcionesDeSuscripcion(tipo)).data,
  })

export function useGuardarSuscripcion(tipo: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (eleccion: EleccionDeSuscripcion) => guardarSuscripcion(tipo, eleccion),
    onSuccess: ({ data }) => {
      queryClient.setQueryData(suscripcionQueryKey(tipo), data)
    },
  })
}
