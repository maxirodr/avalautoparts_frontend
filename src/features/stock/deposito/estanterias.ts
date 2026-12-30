import type { SelectOption } from '@/shared/ui/SelectField'
import type { Conservacion } from '../api/stockApi'
import type { Deposito } from '../depositos/depositosApi'
import { CONSERVACION } from '../mostrador/etiquetas'

/** Las estanterías en uso, con los lugares libres si tienen tope: la capacidad informa, no bloquea. */
export function opcionesDeEstanteria(
  depositos: readonly Deposito[],
  agrupar = false,
): SelectOption[] {
  return depositos.flatMap(({ nombre: deposito, estanterias }) =>
    estanterias
      .filter(({ activo }) => activo)
      .map(({ uuid, nombre, libres }) => ({
        value: uuid,
        label: libres === null ? nombre : `${nombre} · ${String(libres)} libres`,
        ...(agrupar ? { group: deposito } : {}),
      })),
  )
}

const CONSERVACIONES: readonly Conservacion[] = ['muy_bueno', 'bueno', 'regular', 'malo']

export const OPCIONES_DE_ESTADO: readonly SelectOption[] = CONSERVACIONES.map((valor) => ({
  value: valor,
  label: CONSERVACION[valor],
}))

/** Lo elegido en el campo «Estado», o nada si se dejó sin calificar. */
export function comoConservacion(valor: string): Conservacion | null {
  return CONSERVACIONES.find((estado) => estado === valor) ?? null
}
