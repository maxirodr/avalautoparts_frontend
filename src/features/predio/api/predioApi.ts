import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

export const fotoSchema = z.object({
  uuid: z.string(),
  url: z.string(),
  url_miniatura: z.string(),
})
export type Foto = z.infer<typeof fotoSchema>

export const vehiculoSchema = z.object({
  uuid: z.string(),
  /** `null` solo en el que está por identificar. */
  rp: z.number().nullable(),
  tipo_caso: z.string().nullable(),
  dominio: z.string().nullable(),
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  version: z.string().nullable(),
  anio: z.number().nullable(),
  numero_chasis: z.string().nullable(),
  /** Qué lleva pintado: el RP o, sin documentación, la patente. */
  marca_fisica: z.enum(['rp', 'patente']).nullable(),
  apto: z.boolean(),
  motivo_no_apto: z.string().nullable(),
  /** Está parado en un predio: no se recibe de nuevo y se puede cambiar de lugar. */
  en_predio: z.boolean(),
  /** Dónde está, si ya se recibió. */
  ubicacion: z.string().nullable(),
  /** La recepción a la que se le pueden seguir sumando fotos. */
  recepcion_uuid: z.string().nullable(),
  /** Las del caso: contra ellas se compara lo que llega. */
  fotos: z.array(fotoSchema),
})
export type Vehiculo = z.infer<typeof vehiculoSchema>

export const piezaEsperadaSchema = z.object({
  uuid: z.string(),
  descripcion: z.string(),
  con_documentacion: z.boolean(),
})
export type PiezaEsperada = z.infer<typeof piezaEsperadaSchema>

export const vehiculoEsperadoSchema = vehiculoSchema.extend({
  piezas: z.array(piezaEsperadaSchema),
})
export type VehiculoEsperado = z.infer<typeof vehiculoEsperadoSchema>

export const sectorSchema = z.object({
  uuid: z.string(),
  etiqueta: z.string(),
  es_provisorio: z.boolean(),
  /** `null` = sin tope (la ubicación provisoria). */
  libres: z.number().nullable(),
  lleno: z.boolean(),
})
export type SectorLibre = z.infer<typeof sectorSchema>

export const predioLibreSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  sectores: z.array(sectorSchema),
})
export type PredioLibre = z.infer<typeof predioLibreSchema>

export const buscarVehiculos = (buscar: string) =>
  apiRequest(`/predio/vehiculos${queryString({ buscar })}`, { schema: z.array(vehiculoSchema) })

export const fetchEsperados = () =>
  apiRequest('/predio/vehiculos-esperados', { schema: z.array(vehiculoEsperadoSchema) })

export const fetchPiezasEsperadas = (casoUuid: string) =>
  apiRequest(`/predio/vehiculos/${encodeURIComponent(casoUuid)}/piezas`, {
    schema: z.array(piezaEsperadaSchema),
  })

export const fetchLugaresLibres = () =>
  apiRequest('/predio/lugares-libres', { schema: z.array(predioLibreSchema) })
