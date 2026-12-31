import type { TipoDeParte } from './partidoApi'

export const NOMBRE_DE_LA_PARTE: Record<TipoDeParte, string> = {
  chasis: 'Chasis',
  cabina: 'Cabina',
}

export const LA_OTRA_PARTE: Record<TipoDeParte, TipoDeParte> = {
  chasis: 'cabina',
  cabina: 'chasis',
}

export const PASAR_A: Record<TipoDeParte, string> = {
  chasis: 'Pasar al chasis',
  cabina: 'Pasar a la cabina',
}

/** Quién ve las piezas del vehículo en sus grupos: los mismos del servidor. */
export const PERMISOS_QUE_VEN_EL_VEHICULO = [
  'stock.consultar',
  'stock.deposito',
  'stock.consultar_todo',
] as const

/** Partir, ubicar las partes y cambiar una pieza de grupo es trabajo del depósito. */
export const PERMISO_DE_PARTIR = 'stock.deposito'
