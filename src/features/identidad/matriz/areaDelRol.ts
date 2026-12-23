import { useEffect } from 'react'
import { useOpcionesDePersonas } from '../personas/usePersonas'

export interface AreaQueAdministra {
  uuid: string
  nombre: string
}

/** Las áreas que administra quien mira: las únicas en las que puede crear un rol. */
export function useAreasQueAdministra(porArea: boolean): AreaQueAdministra[] | null {
  const opciones = useOpcionesDePersonas(porArea)
  if (!porArea) return null
  return (opciones.data?.areas ?? []).filter(({ asignable }) => asignable)
}

/** Con una sola área, ya viene elegida. */
export const areaElegida = (areas: readonly AreaQueAdministra[] | null): string =>
  areas?.length === 1 ? (areas[0]?.uuid ?? '') : ''

/**
 * Con una sola área, queda elegida apenas llegan: pueden llegar con el diálogo ya abierto, y el
 * select la muestra aunque el formulario todavía no la tenga.
 */
export function useAreaUnica(
  areas: readonly AreaQueAdministra[] | null,
  actual: string,
  elegir: (uuid: string) => void,
) {
  const unica = areaElegida(areas)
  useEffect(() => {
    if (actual === '' && unica !== '') elegir(unica)
  }, [actual, unica, elegir])
}

/** Vacía la elige el servidor (ninguna); para quien administra áreas, es obligatoria. */
export function areaFaltante(areas: readonly AreaQueAdministra[] | null, area: string) {
  return areas !== null && area === '' ? 'Elegí en qué área queda el rol.' : null
}
