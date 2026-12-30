import { randomUUID } from 'node:crypto'
import type { Archivo } from '../../../scripts/puerta/cliente.ts'

/**
 * Planillas inventadas para la herramienta de importación: nunca datos reales. Los RP son altos
 * (desde 500.000.000) para no chocar con los de los datos de prueba ni con los casos nuevos.
 */
const DESDE_2026_12_01 = Date.UTC(2026, 11, 1)
/** Crece con el tiempo: otra corrida sobre la misma base (PUERTA_REUSAR_BASE) no repite ninguno. */
const BASE = 500_000_000 + Math.floor((Date.now() - DESDE_2026_12_01) / 60_000) * 100
let ultimo = 0

/** Un RP que nadie usó, distinto en cada llamada. */
export function rpNuevo(): number {
  ultimo += 1
  return BASE + ultimo
}

type Fila = readonly (string | number)[]

/** Un CSV con «;», como lo exporta el sistema actual. */
export function csv(nombre: string, filas: readonly Fila[]): Archivo {
  const texto = filas.map((fila) => fila.map(String).join(';')).join('\n')
  return {
    nombre: `${nombre}-${randomUUID().slice(0, 8)}.csv`,
    tipo: 'text/csv',
    contenido: Buffer.from(`${texto}\n`, 'utf8'),
  }
}

/** Casos del sistema actual, todos IPV, con la marca y el modelo de los datos de prueba. */
export const planillaDeCasos = (nombre: string, rps: readonly number[]) =>
  csv(nombre, [
    ['Alta 04d', 'Fecha', 'IPV', 'Marca', 'Modelo'],
    ...rps.map((rp) => [rp, '01/12/2026', 'Sí', 'Marca E2E', 'Modelo E2E']),
  ])

export interface Posicion {
  rp: number
  zona: string
  sector: number
  dominio?: string
}

/** Qué vehículo está en qué zona y sector del predio elegido. */
export const planillaDePosiciones = (nombre: string, posiciones: readonly Posicion[]) =>
  csv(nombre, [
    ['RP', 'Zona', 'Sector', 'Dominio'],
    ...posiciones.map(({ rp, zona, sector, dominio = '' }) => [rp, zona, sector, dominio]),
  ])

/** Una zona que no es una letra: la fila queda para revisar ya en la vista previa. */
export const ZONA_INVALIDA = '12'
/** Empieza con «=»: en el informe de errores tiene que salir escapada. */
export const CELDA_PELIGROSA = '=1+1'

/** Piezas del stock del sistema actual, sin oblea, de un vehículo ya cargado. */
export const planillaDeStock = (nombre: string, pieza: string, rp: number, cantidad: number) =>
  csv(nombre, [
    ['Pieza', 'Oblea', 'RP', 'Ubicación'],
    ...Array.from({ length: cantidad }, () => [pieza, '', rp, '']),
  ])

/** El listado diario de ventas del sistema viejo. */
export const planillaDeVentas = (
  nombre: string,
  ventas: readonly { pieza: string; rp: number }[],
) => csv(nombre, [['Pieza', 'Oblea', 'RP'], ...ventas.map(({ pieza, rp }) => [pieza, '', rp])])
