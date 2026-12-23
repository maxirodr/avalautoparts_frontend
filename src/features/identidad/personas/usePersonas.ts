import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import { perfilQueryKey } from '../session/perfilQuery'
import {
  crearPersona,
  fetchFicha,
  fetchOpciones,
  fetchPersonas,
  fetchResumen,
  type FichaDePersona,
  type FiltrosDePersonas,
} from './personasApi'

export const personasQueryKey = ['identidad', 'personas'] as const
const fichaKey = (uuid: string) => [...personasQueryKey, 'ficha', uuid] as const

export function usePersonas(filtros: FiltrosDePersonas) {
  return useQuery({
    queryKey: [...personasQueryKey, 'listado', filtros],
    queryFn: () => fetchPersonas(filtros),
    placeholderData: keepPreviousData,
  })
}

export function useResumenDePersonas() {
  return useQuery({
    queryKey: [...personasQueryKey, 'resumen'],
    queryFn: async () => (await fetchResumen()).data,
  })
}

export function useOpcionesDePersonas(habilitada = true) {
  return useQuery({
    queryKey: [...personasQueryKey, 'opciones'],
    enabled: habilitada,
    queryFn: async () => (await fetchOpciones()).data,
  })
}

export function useFicha(uuid: string) {
  return useQuery({
    queryKey: fichaKey(uuid),
    queryFn: async () => (await fetchFicha(uuid)).data,
  })
}

/** Tras un cambio: la ficha nueva, el listado y los números; y mi sesión, por si me toca a mí. */
function useAlCambiarPersona() {
  const queryClient = useQueryClient()
  return async ({ data }: ApiSuccess<FichaDePersona>) => {
    queryClient.setQueryData(fichaKey(data.uuid), data)
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...personasQueryKey, 'listado'] }),
      queryClient.invalidateQueries({ queryKey: [...personasQueryKey, 'resumen'] }),
      queryClient.invalidateQueries({ queryKey: perfilQueryKey }),
    ])
  }
}

export function useCrearPersona() {
  const alCambiar = useAlCambiarPersona()
  return useMutation({ mutationFn: crearPersona, onSuccess: alCambiar })
}

/** Cualquier cambio sobre una persona: todos devuelven su ficha actualizada. */
export function useCambiarPersona<TCambio>(
  cambiar: (cambio: TCambio) => Promise<ApiSuccess<FichaDePersona>>,
) {
  const alCambiar = useAlCambiarPersona()
  return useMutation({ mutationFn: cambiar, onSuccess: alCambiar })
}
