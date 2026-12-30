import { z } from 'zod'
import { downloadFile } from '@/shared/api/downloadFile'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { mapaDe } from './mapa'

const texto = z.string().nullable()

const lugarSchema = z.object({ uuid: z.string(), nombre: z.string() })

const tipoSchema = z.object({
  tipo: z.string(),
  nombre: z.string(),
  columnas: z.array(z.object({ nombre: z.string(), obligatoria: z.boolean() })),
  /** Si la planilla es de un lugar: un predio o un depósito, elegido de `lugares`. */
  lugar: z.enum(['predio', 'deposito']).nullable(),
  lugares: z.array(lugarSchema),
  admite_desde: z.boolean(),
})
export type TipoDePlanilla = z.infer<typeof tipoSchema>

const corridaSchema = z.object({
  uuid: z.string(),
  tipo: z.string(),
  tipo_nombre: z.string(),
  archivo: texto,
  hoja: texto,
  lugar: texto,
  desde: texto,
  estado: z.string(),
  se_puede_confirmar: z.boolean(),
  filas: z.object({
    total: z.number(),
    validas: z.number(),
    rechazadas: z.number(),
    salteadas: z.number(),
    con_aviso: z.number(),
  }),
  subida_at: texto,
  aplicada_at: texto,
})
export type Corrida = z.infer<typeof corridaSchema>

const detalleSchema = corridaSchema.extend({
  rechazos_por_motivo: mapaDe(z.number()),
  avisos_por_motivo: mapaDe(z.number()),
})
export type DetalleDeLaCorrida = z.infer<typeof detalleSchema>

const motivoSchema = z.object({ codigo: z.string(), detalle: z.string() })
const celdaSchema = z.union([z.string(), z.number(), z.boolean(), z.null()])

const filaSchema = z.object({
  numero: z.number(),
  estado: z.string(),
  celdas: mapaDe(celdaSchema),
  errores: z.array(motivoSchema),
  avisos: z.array(motivoSchema),
})
export type FilaDeLaCorrida = z.infer<typeof filaSchema>

export const FILTROS_DE_FILAS = ['valida', 'error', 'omitida', 'aplicada', 'con_aviso'] as const
export type FiltroDeFilas = (typeof FILTROS_DE_FILAS)[number]

const corridaPath = (uuid: string) => `/importacion/corridas/${encodeURIComponent(uuid)}`

export const fetchTipos = () => apiRequest('/importacion/tipos', { schema: z.array(tipoSchema) })

export const fetchCorridas = (page: number) =>
  apiPage(`/importacion/corridas${queryString({ page })}`, { itemSchema: corridaSchema })

export const fetchCorrida = (uuid: string) =>
  apiRequest(corridaPath(uuid), { schema: detalleSchema })

export const fetchFilas = (
  uuid: string,
  { estado, page }: { estado: FiltroDeFilas | null; page: number },
) =>
  apiPage(`${corridaPath(uuid)}/filas${queryString({ estado, page })}`, {
    itemSchema: filaSchema,
  })

export interface PlanillaParaSubir {
  tipo: string
  archivo: File
  ubicacion: string | null
  desde: string | null
  hoja: string | null
}

export function subirPlanilla({ tipo, archivo, ubicacion, desde, hoja }: PlanillaParaSubir) {
  const body = new FormData()
  body.set('tipo', tipo)
  body.set('archivo', archivo)
  if (ubicacion !== null) body.set('ubicacion', ubicacion)
  if (desde !== null) body.set('desde', desde)
  if (hoja !== null) body.set('hoja', hoja)
  return apiRequest('/importacion/corridas', { method: 'POST', body, schema: detalleSchema })
}

export const confirmarCorrida = (uuid: string) =>
  apiRequest(`${corridaPath(uuid)}/aplicar`, { method: 'POST', schema: detalleSchema })

export const descargarRechazos = (uuid: string) =>
  downloadFile(`${corridaPath(uuid)}/rechazos`, `errores-${uuid}.csv`)
