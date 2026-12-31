import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const cuentaSchema = z.object({ tope: z.number(), ocupados: z.number(), libres: z.number() })

export const sectorOcupadoSchema = z.object({
  uuid: z.string(),
  etiqueta: z.string(),
  es_provisorio: z.boolean(),
  /** `null` = sin tope (la ubicación provisoria). */
  tope: z.number().nullable(),
  ocupados: z.number(),
  libres: z.number().nullable(),
  lleno: z.boolean(),
})
export type SectorOcupado = z.infer<typeof sectorOcupadoSchema>

const zonaOcupadaSchema = cuentaSchema.extend({
  uuid: z.string(),
  letra: z.string(),
  nombre: z.string().nullable(),
  sectores: z.array(sectorOcupadoSchema),
})
export type ZonaOcupada = z.infer<typeof zonaOcupadaSchema>

const predioOcupadoSchema = cuentaSchema.extend({
  uuid: z.string(),
  nombre: z.string(),
  porcentaje_ocupado: z.number(),
  zonas: z.array(zonaOcupadaSchema),
})
export type PredioOcupado = z.infer<typeof predioOcupadoSchema>

export const ocupacionSchema = z.object({
  resumen: cuentaSchema.extend({
    porcentaje_ocupado: z.number(),
    recibidos_hoy: z.number(),
    sin_identificar: z.number(),
  }),
  predios: z.array(predioOcupadoSchema),
})
export type Ocupacion = z.infer<typeof ocupacionSchema>

const vehiculoParadoSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  dominio: z.string().nullable(),
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  anio: z.number().nullable(),
  /** Del vehículo partido, qué parte está en el sector. Null: el vehículo entero. */
  parte: z.enum(['chasis', 'cabina']).nullable(),
})

export const recepcionDelDiaSchema = z.object({
  uuid: z.string(),
  recibida_at: z.string(),
  recibida_por: z.string().nullable(),
  vehiculo: z.object({
    uuid: z.string().nullable(),
    rp: z.number().nullable(),
    dominio: z.string().nullable(),
    marca: z.string().nullable(),
    modelo: z.string().nullable(),
  }),
  ubicacion: z.string().nullable(),
  apto: z.boolean(),
  motivo_no_apto: z.string().nullable(),
  falta_identificar: z.boolean(),
  comentario: z.string().nullable(),
  diferencias: z.number(),
})
export type RecepcionDelDia = z.infer<typeof recepcionDelDiaSchema>

export const fetchOcupacion = () => apiRequest('/predio/ocupacion', { schema: ocupacionSchema })

export const fetchVehiculosDelSector = (sector: string) =>
  apiRequest(`/predio/sectores/${encodeURIComponent(sector)}/vehiculos`, {
    schema: z.array(vehiculoParadoSchema),
  })

export const fetchRecepciones = (filtros: { dia?: string; sin_identificar?: 1; page: number }) =>
  apiPage(`/predio/recepciones${queryString(filtros)}`, { itemSchema: recepcionDelDiaSchema })
