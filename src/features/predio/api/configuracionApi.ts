import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

export const FUNCIONES = [
  { value: 'vende', label: 'Vende' },
  { value: 'desarma_exterior', label: 'Desarma el exterior' },
  { value: 'desarma_interior', label: 'Desarma el interior' },
  { value: 'guarda_autos', label: 'Guarda autos' },
  { value: 'guarda_autopartes', label: 'Guarda autopartes' },
] as const

export const TIPOS = [
  { value: 'propia', label: 'Propia' },
  { value: 'deposito_tercero', label: 'Depósito de terceros' },
] as const

export const ubicacionSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  tipo: z.string(),
  direccion: z.string().nullable(),
  activo: z.boolean(),
  funciones: z.array(z.string()),
})
export type Ubicacion = z.infer<typeof ubicacionSchema>

export const sectorSchema = z.object({
  uuid: z.string(),
  numero: z.number().nullable(),
  nombre: z.string().nullable(),
  es_provisorio: z.boolean(),
  tope: z.number().nullable(),
  activo: z.boolean(),
})
export type Sector = z.infer<typeof sectorSchema>

export const zonaSchema = z.object({
  uuid: z.string(),
  letra: z.string(),
  nombre: z.string().nullable(),
  tope: z.number(),
  activo: z.boolean(),
  sectores: z.array(sectorSchema).default([]),
})
export type Zona = z.infer<typeof zonaSchema>

export const fetchUbicaciones = () =>
  apiRequest('/predio/ubicaciones', { schema: z.array(ubicacionSchema) })

export const fetchZonas = (ubicacion: string) =>
  apiRequest(`/predio/ubicaciones/${encodeURIComponent(ubicacion)}/zonas`, {
    schema: z.array(zonaSchema),
  })

/** Qué se guarda y dónde: `POST` si es nuevo, `PUT` si ya existe. */
export interface Guardado {
  method: 'POST' | 'PUT'
  path: string
  body: Record<string, unknown>
}

export const guardar = ({ method, path, body }: Guardado) =>
  apiRequest(path, { method, body, schema: z.unknown() })
