import type { Franja } from './horariosApi'

export const DIAS = [
  { value: '1', label: 'Lunes' },
  { value: '2', label: 'Martes' },
  { value: '3', label: 'Miércoles' },
  { value: '4', label: 'Jueves' },
  { value: '5', label: 'Viernes' },
  { value: '6', label: 'Sábado' },
  { value: '7', label: 'Domingo' },
] as const

/** Mismo límite que el servidor. */
export const FRANJAS_MAX = 21
export const FRANJA_NUEVA: Franja = { dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '18:00' }

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

/** Las mismas reglas que el servidor, para avisar antes de mandar. `null` = está bien. */
export function errorDeFranja({ dias, desde, hasta }: Franja): string | null {
  if (dias.length === 0) return 'Elegí al menos un día.'
  if (!HORA.test(desde)) return 'Escribí la hora de entrada, por ejemplo 08:00.'
  if (!HORA.test(hasta) && hasta !== '24:00') {
    return 'Escribí la hora de salida, por ejemplo 18:00.'
  }
  if (hasta <= desde) {
    return 'La hora de salida tiene que ser después de la de entrada. Si cruza la medianoche, cargá dos franjas.'
  }
  return null
}
