import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import {
  fetchCasos,
  fetchModelos,
  fetchOpcionesDeCasos,
  fetchPiezasDelCatalogo,
  fetchResumenDeCasos,
  fetchRpPropuesto,
  SIN_FILTROS,
  type FiltrosDeCasos,
} from './api/casosApi'
import { fetchCompania, fetchCompanias } from './api/companiasApi'
import { fetchFichaDelCaso, type FichaDelCaso } from './api/fichaApi'

export const casosQueryKey = ['casos'] as const
export const fichaDelCasoKey = (uuid: string) => [...casosQueryKey, 'ficha', uuid] as const

/** Listas que cambian poco: no se vuelven a pedir en cada pantalla. */
const MAESTROS_MS = 5 * 60_000
/** El tope de la API: las compañías que se eligen en una lista entran todas. */
const TODAS = 100

export function useCasos(filtros: FiltrosDeCasos) {
  return useQuery({
    queryKey: [...casosQueryKey, 'bandeja', filtros],
    queryFn: () => fetchCasos(filtros),
    placeholderData: keepPreviousData,
  })
}

/** Unos pocos casos por RP, dominio o siniestro, para elegir uno. Sin texto no busca. */
export function useBuscarCasos(buscar: string) {
  return useQuery({
    queryKey: [...casosQueryKey, 'bandeja', 'buscar', buscar],
    queryFn: async () => (await fetchCasos({ ...SIN_FILTROS, buscar })).items,
    enabled: buscar !== '',
  })
}

export function useResumenDeCasos() {
  return useQuery({
    queryKey: [...casosQueryKey, 'resumen'],
    queryFn: async () => (await fetchResumenDeCasos()).data,
  })
}

export function useOpcionesDeCasos() {
  return useQuery({
    queryKey: [...casosQueryKey, 'opciones'],
    queryFn: async () => (await fetchOpcionesDeCasos()).data,
    staleTime: MAESTROS_MS,
  })
}

export function useRpPropuesto(enabled: boolean) {
  return useQuery({
    queryKey: [...casosQueryKey, 'rp-propuesto'],
    queryFn: async () => (await fetchRpPropuesto()).data.rp,
    enabled,
  })
}

export function useModelos(marca: string) {
  return useQuery({
    queryKey: [...casosQueryKey, 'modelos', marca],
    queryFn: async () => (await fetchModelos(marca)).data,
    enabled: marca !== '',
    staleTime: MAESTROS_MS,
  })
}

export function useCompaniasActivas() {
  return useQuery({
    queryKey: [...casosQueryKey, 'companias', 'activas'],
    queryFn: async () => (await fetchCompanias({ solo_activas: 1, per_page: TODAS })).items,
  })
}

export function useCompania(uuid: string) {
  return useQuery({
    queryKey: [...casosQueryKey, 'companias', 'una', uuid],
    queryFn: async () => (await fetchCompania(uuid)).data,
    enabled: uuid !== '',
  })
}

export function usePiezasDelCatalogo(tipoVehiculo: string) {
  return useQuery({
    queryKey: [...casosQueryKey, 'piezas', tipoVehiculo],
    queryFn: async () => (await fetchPiezasDelCatalogo(tipoVehiculo)).data,
    enabled: tipoVehiculo !== '',
    staleTime: MAESTROS_MS,
  })
}

export function useFichaDelCaso(uuid: string) {
  return useQuery({
    queryKey: fichaDelCasoKey(uuid),
    queryFn: async () => (await fetchFichaDelCaso(uuid)).data,
  })
}

/** Un cambio que devuelve la ficha entera: queda al día la ficha y se vuelven a pedir los listados. */
export function useCambiarCaso<TCambio>(
  cambiar: (cambio: TCambio) => Promise<ApiSuccess<FichaDelCaso>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(fichaDelCasoKey(data.uuid), data)
      await invalidarListados(queryClient)
    },
  })
}

/** Un cambio que devuelve solo lo que tocó (un documento, una foto): la ficha se vuelve a pedir. */
export function useCambiarParteDelCaso<TCambio, TParte>(
  uuid: string,
  cambiar: (cambio: TCambio) => Promise<ApiSuccess<TParte>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fichaDelCasoKey(uuid) })
      await invalidarListados(queryClient)
    },
  })
}

async function invalidarListados(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all(
    ['bandeja', 'resumen', 'rp-propuesto'].map((cual) =>
      queryClient.invalidateQueries({ queryKey: [...casosQueryKey, cual] }),
    ),
  )
}
