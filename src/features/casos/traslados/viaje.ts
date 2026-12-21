import { z } from 'zod'
import { centavosDe, importeEditable } from '@/shared/format/dinero'
import type { ViajePedido } from '../api/trasladosApi'

const letras = (largo: number) => z.string().trim().max(largo, `Puede tener hasta ${largo} letras.`)

/** Vacío, o un importe como se escribe acá: «320.000,50». */
export const importeOpcional = z
  .string()
  .trim()
  .refine((texto) => texto === '' || centavosDe(texto) !== null, {
    error: 'Escribí el importe así: 320.000,50',
  })

export const camposDelViaje = {
  lleva: z.enum(['propia', 'tercero']),
  transporte: z.string(),
  chofer: letras(80),
  costo: importeOpcional,
  comentario: letras(255),
}
export type ViajeDelForm = z.infer<z.ZodObject<typeof camposDelViaje>>

/** Con un tercero hay que decir cuál. */
export const conSuTransporte = ({ lleva, transporte }: ViajeDelForm) =>
  lleva === 'propia' || transporte !== ''
export const FALTA_TRANSPORTE = { path: ['transporte'], error: 'Elegí el transporte.' }

interface ViajeGuardado {
  grua_propia: boolean
  transporte: { uuid: string } | null
  chofer: string | null
  costo?: number | null | undefined
  comentario: string | null
}

export const valoresDelViaje = (viaje: ViajeGuardado | null): ViajeDelForm => ({
  lleva: viaje?.grua_propia === false ? 'tercero' : 'propia',
  transporte: viaje?.transporte?.uuid ?? '',
  chofer: viaje?.chofer ?? '',
  costo: importeEditable(viaje?.costo),
  comentario: viaje?.comentario ?? '',
})

const oNull = (texto: string) => (texto === '' ? null : texto)

export const viajePedido = (viaje: ViajeDelForm): ViajePedido => ({
  grua_propia: viaje.lleva === 'propia',
  transporte: oNull(viaje.transporte),
  chofer: oNull(viaje.chofer),
  costo: centavosDe(viaje.costo),
  comentario: oNull(viaje.comentario),
})
