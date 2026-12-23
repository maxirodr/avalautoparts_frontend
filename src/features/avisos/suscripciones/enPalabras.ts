import type { Suscripcion } from './suscripcionesApi'

/** A quién le llega, dicho como lo diría una persona. Sin nadie elegido, a los administradores generales. */
export function enPalabras({ personas, roles, permisos }: Suscripcion): string {
  const nombres = [
    ...roles.map(({ nombre }) => `rol ${nombre}`),
    ...permisos.map(({ descripcion }) => `quienes pueden ${descripcion}`),
    ...personas.map(({ nombre }) => nombre),
  ]
  return nombres.length === 0 ? 'Los administradores generales' : nombres.join(', ')
}
