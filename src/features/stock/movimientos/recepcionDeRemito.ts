import { z } from 'zod'
import type { LineaRecibida, Remito } from './remitosApi'

const respuestaSchema = z.object({ llego: z.boolean().nullable(), motivo: z.string() })
export type Respuesta = z.infer<typeof respuestaSchema>

/** Lo que se va diciendo de cada pieza al recibir; se guarda solo en el equipo mientras se carga. */
export const cargaDeRecepcionSchema = z.object({ lineas: z.record(z.string(), respuestaSchema) })
export type CargaDeRecepcion = z.infer<typeof cargaDeRecepcionSchema>

export const VERSION_DE_LA_RECEPCION = 1
export const SIN_RESPUESTA: Respuesta = { llego: null, motivo: '' }
const MOTIVO_MAXIMO = 200

/** Lo que falta decir de una pieza antes de confirmar; `null` si está completa. Es forma: lo demás lo decide el servidor. */
export function loQueFalta({ llego, motivo }: Respuesta): string | null {
  if (llego === null) return 'Decí si llegó o no llegó.'
  if (llego) return null
  if (motivo.trim() === '') return 'Contá qué pasó con la pieza que no llegó.'
  return motivo.trim().length > MOTIVO_MAXIMO ? `Hasta ${String(MOTIVO_MAXIMO)} letras.` : null
}

export const respuestaDe = (carga: CargaDeRecepcion, pieza: string): Respuesta =>
  carga.lineas[pieza] ?? SIN_RESPUESTA

/** Todas las piezas del remito, cada una con su respuesta. */
export function lineasParaMandar(remito: Remito, carga: CargaDeRecepcion): LineaRecibida[] {
  return remito.lineas.map(({ pieza_uuid }) => {
    const { llego, motivo } = respuestaDe(carga, pieza_uuid)
    return llego === false
      ? { pieza: pieza_uuid, llego: false, motivo: motivo.trim() }
      : { pieza: pieza_uuid, llego: true }
  })
}
