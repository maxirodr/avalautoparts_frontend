import type { Oblea } from '../api/obleasApi'

export const ESTADOS_DE_OBLEA = [
  { value: 'disponible', label: 'Disponibles' },
  { value: 'asignada', label: 'Asignadas a una pieza' },
  { value: 'reemplazada', label: 'Reemplazadas' },
  { value: 'dada_de_baja', label: 'Dadas de baja' },
  { value: 'denunciada', label: 'Denunciadas' },
] as const

const PALABRAS: ReadonlyMap<string, string> = new Map([
  ['disponible', 'Disponible'],
  ['asignada', 'Asignada'],
  ['reemplazada', 'Reemplazada'],
  ['dada_de_baja', 'Dada de baja'],
  ['denunciada', 'Denunciada'],
])

export const palabraDelEstado = ({ estado, perdida_at }: Oblea): string =>
  estado === 'asignada' && perdida_at !== null
    ? 'Perdida · la pieza queda solo para venta directa'
    : (PALABRAS.get(estado) ?? 'Sin llegar')

/** Se puede registrar como perdida mientras esté en el stock o en una pieza, una sola vez. */
export const sePuedePerder = ({ estado, perdida_at }: Oblea): boolean =>
  perdida_at === null && (estado === 'disponible' || estado === 'asignada')

export const sePuedeDenunciar = ({ estado, perdida_at }: Oblea): boolean =>
  estado === 'dada_de_baja' || (estado === 'asignada' && perdida_at !== null)
