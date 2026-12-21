import type { VehiculoDelTramite } from '../api/bandejaApi'

type Vehiculo = Pick<VehiculoDelTramite, 'marca' | 'modelo' | 'anio'>

export const nombreDelVehiculo = (vehiculo: Vehiculo | null): string =>
  [vehiculo?.marca, vehiculo?.modelo, vehiculo?.anio].filter(Boolean).join(' ') ||
  'Vehículo sin datos'

export const rpDe = (rp: number | null | undefined): string =>
  rp === null || rp === undefined ? 'Sin RP' : `RP ${rp}`

export const dias = (cantidad: number): string => (cantidad === 1 ? '1 día' : `${cantidad} días`)

export function vencimiento(diasParaVencer: number): string {
  if (diasParaVencer < 0) return `Venció hace ${dias(-diasParaVencer)}`
  if (diasParaVencer === 0) return 'Vence hoy'
  return diasParaVencer === 1 ? 'Queda 1 día' : `Quedan ${dias(diasParaVencer)}`
}
