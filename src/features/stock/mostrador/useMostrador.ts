import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import {
  buscarEnElMostrador,
  CAMPOS_DE_BUSQUEDA,
  fetchFicha,
  fetchOpciones,
  type FiltrosDelMostrador,
} from '../api/stockApi'

const PAGINA = 'pagina'

/** La búsqueda vive en la dirección: al volver de la ficha, los resultados siguen ahí. */
export function useBusquedaEnLaDireccion() {
  const [params, setParams] = useSearchParams()
  const filtros: FiltrosDelMostrador = {}
  for (const campo of CAMPOS_DE_BUSQUEDA) {
    const valor = params.get(campo)
    if (valor !== null && valor !== '') filtros[campo] = valor
  }
  const pagina = Math.max(1, Math.trunc(Number(params.get(PAGINA) ?? '1')) || 1)

  const irA = (nuevos: FiltrosDelMostrador, nuevaPagina = 1) => {
    const siguientes = new URLSearchParams()
    for (const campo of CAMPOS_DE_BUSQUEDA) {
      const valor = nuevos[campo]?.trim() ?? ''
      if (valor !== '') siguientes.set(campo, valor)
    }
    if (nuevaPagina > 1) siguientes.set(PAGINA, String(nuevaPagina))
    setParams(siguientes)
  }
  return { filtros, pagina, irA, hayBusqueda: Object.keys(filtros).length > 0 }
}

export const useMostrador = (filtros: FiltrosDelMostrador, pagina: number, activa: boolean) =>
  useQuery({
    queryKey: ['stock', 'mostrador', filtros, pagina],
    queryFn: ({ signal }) => buscarEnElMostrador(filtros, pagina, signal),
    enabled: activa,
    placeholderData: keepPreviousData,
  })

export const useOpciones = () =>
  useQuery({
    queryKey: ['stock', 'opciones'],
    queryFn: async () => (await fetchOpciones()).data,
    staleTime: 5 * 60_000,
  })

export const useFicha = (uuid: string) =>
  useQuery({
    queryKey: ['stock', 'pieza', uuid],
    queryFn: async () => (await fetchFicha(uuid)).data,
  })
