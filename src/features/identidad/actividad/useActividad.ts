import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { SelectOption } from '@/shared/ui/SelectField'
import { usePersonas } from '../personas/usePersonas'
import { usePerfil } from '../session/PerfilContext'
import { fetchActividad, type FiltrosDeActividad, type Registro } from './actividadApi'

export function useActividad(filtros: FiltrosDeActividad, page: number) {
  return useQuery({
    queryKey: ['identidad', 'actividad', 'listado', filtros, page],
    queryFn: () => fetchActividad(filtros, page),
    placeholderData: keepPreviousData,
  })
}

/**
 * Las personas del filtro. Quien administra personas las tiene todas; el resto (supervisión) no
 * puede pedir el listado, así que elige entre las que aparecen en lo que está viendo.
 */
export function usePersonasDelFiltro(
  registros: readonly Registro[],
  elegida: SelectOption | null,
): SelectOption[] {
  const administra = usePerfil()?.administra_personas === true
  const todas = usePersonas({ per_page: 100 }, administra)
  const opciones = new Map<string, string>()
  if (elegida !== null) opciones.set(elegida.value, elegida.label)
  for (const { uuid, nombre } of todas.data?.items ?? []) opciones.set(uuid, nombre)
  for (const { persona } of registros) {
    if (persona !== null) opciones.set(persona.uuid, persona.nombre)
  }
  return [...opciones]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
}
