import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { achicarFoto } from '@/shared/offline/achicarFoto'

const resumenSchema = z.object({
  /** Cuántos días para atrás cuenta el resumen: lo configura el cliente. */
  dias: z.number(),
  registradas: z.number(),
  esperando_aprobacion: z.number(),
  resueltas: z.number(),
  con_foto: z.number(),
})
export type ResumenDeFaltantes = z.infer<typeof resumenSchema>

const estadoSchema = z.enum(['abierto', 'esperando_aprobacion', 'resuelto'])
const resolucionSchema = z.enum(['ubicacion_corregida', 'baja', 'aparecio'])
export type Resolucion = z.infer<typeof resolucionSchema>

const faltanteSchema = z.object({
  uuid: z.string(),
  cuando: z.string(),
  pieza: z.object({
    uuid: z.string(),
    nombre: z.string(),
    identificacion: z.string(),
    rp: z.number().nullable(),
    vehiculo: z.string().nullable(),
    donde: z.string().nullable(),
    situacion: z.string(),
  }),
  /** Dónde decía el sistema que estaba cuando se la buscó. */
  el_sistema_decia: z.string(),
  motivo: z.string(),
  foto_url: z.string().nullable(),
  registrado_por: z.string(),
  /** La buscaron y no estaba, no llegó con su remito o nace del rechazo de una orden. */
  origen: z.enum(['registro', 'remito', 'rechazo_orden']),
  estado: estadoSchema,
  resolucion: resolucionSchema.nullable(),
  nota: z.string().nullable(),
  resuelto_por: z.string().nullable(),
  resuelto_at: z.string().nullable(),
  /** El pedido de aprobación del ajuste que nace de un rechazo, mientras espera; y si quien mira lo puede resolver. */
  autorizacion_uuid: z.string().nullable().default(null),
  puede_resolver_ajuste: z.boolean().default(false),
})
export type Faltante = z.infer<typeof faltanteSchema>

export type Cuales = 'abiertos' | 'resueltos'

const BASE = '/stock/faltantes'
export const CLAVE_FALTANTES = ['stock', 'faltantes'] as const

export const fetchResumenDeFaltantes = () =>
  apiRequest(`${BASE}/resumen`, { schema: resumenSchema })

export const fetchFaltantes = (estado: Cuales, page: number) =>
  apiPage(`${BASE}${queryString({ estado, page })}`, { itemSchema: faltanteSchema })

export interface ResolucionDeFaltante {
  resolucion: Resolucion
  /** Dónde está de verdad: solo al corregir la ubicación. */
  estanteria: string | null
  nota: string | null
}

export const resolverFaltante = (uuid: string, resolucion: ResolucionDeFaltante) =>
  apiRequest(`${BASE}/${encodeURIComponent(uuid)}/resolucion`, {
    method: 'POST',
    body: resolucion,
    schema: z.object({
      uuid: z.string(),
      estado: estadoSchema,
      resolucion: resolucionSchema.nullable(),
    }),
  })

/** El `uuid` nace en el celular: reenviar el mismo no lo registra dos veces. */
export async function registrarFaltante(
  uuid: string,
  pieza: string,
  motivo: string,
  foto: File | null,
) {
  const datos = new FormData()
  datos.set('uuid', uuid)
  datos.set('pieza', pieza)
  datos.set('motivo', motivo)
  if (foto !== null) {
    const { bytes, mime, nombre } = await achicarFoto(foto)
    datos.set('foto', new Blob([bytes], { type: mime }), nombre)
  }
  return apiRequest(BASE, {
    method: 'POST',
    body: datos,
    schema: z.object({
      uuid: z.string(),
      estado: estadoSchema,
      el_sistema_decia: z.string(),
      con_foto: z.boolean(),
    }),
  })
}
