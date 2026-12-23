import type { Conservacion, Habilitacion, Situacion, VehiculoDeLaPieza } from '../api/stockApi'

export const SITUACION: Record<Situacion, string> = {
  puesta: 'En el vehículo',
  desarmada: 'Desarmada',
  en_estanteria: 'En estantería',
  en_transito: 'Viajando',
  entregada: 'Entregada',
  compactada: 'Compactada',
  dada_de_baja: 'Dada de baja',
}

export const CONSERVACION: Record<Conservacion, string> = {
  muy_bueno: 'Muy bueno',
  bueno: 'Bueno',
  regular: 'Regular',
  malo: 'Malo',
}

export const HABILITACION: Record<Habilitacion, string> = {
  no_aplica: 'Sin documentación',
  pendiente: 'Pendiente de habilitación',
  autorizada: 'Autorizada, espera que termine el trámite',
  habilitada: 'Habilitada',
}

/** «Volkswagen Amarok 2016 · Diésel», con lo que se sepa. */
export function nombreDelVehiculo(vehiculo: VehiculoDeLaPieza): string {
  const { marca, modelo, version, anio, combustible } = vehiculo
  const unidad = [marca, modelo, version, anio].filter((dato) => dato !== null).join(' ')
  return [unidad, combustible].filter((dato) => dato !== null && dato !== '').join(' · ')
}
