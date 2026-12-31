import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { piezaSchema } from '../api/stockApi'

const modeloSchema = z.object({
  marca_id: z.number(),
  marca: z.string().nullable(),
  modelo_id: z.number(),
  modelo: z.string().nullable(),
  anio_desde: z.number(),
  anio_hasta: z.number(),
  nota: z.string().nullable(),
})
export type ModeloEquivalente = z.infer<typeof modeloSchema>

/** Un código de equivalencia: la misma pieza le sirve a todos los modelos y años de su lista. */
const equivalenciaSchema = z.object({
  uuid: z.string(),
  codigo: z.string(),
  descripcion: z.string().nullable(),
  pieza: z.object({ id: z.number(), codigo: z.string().nullable(), nombre: z.string().nullable() }),
  modelos: z.array(modeloSchema),
})
export type Equivalencia = z.infer<typeof equivalenciaSchema>

const opcionesSchema = z.object({
  piezas: z.array(z.object({ id: z.number(), codigo: z.string().nullable(), nombre: z.string() })),
  modelos: z.array(
    z.object({
      marca_id: z.number(),
      marca: z.string(),
      modelo_id: z.number(),
      modelo: z.string(),
    }),
  ),
})
export type OpcionesDeEquivalencias = z.infer<typeof opcionesSchema>

const BASE = '/stock/equivalencias'
export const CLAVE_EQUIVALENCIAS = ['stock', 'equivalencias'] as const
const una = (uuid: string) => `${BASE}/${encodeURIComponent(uuid)}`

export interface FiltrosDeEquivalencias {
  buscar: string
  pieza_catalogo_id: string
  modelo_id: string
}

const sinVacios = (filtros: FiltrosDeEquivalencias) => ({
  buscar: filtros.buscar === '' ? null : filtros.buscar,
  pieza_catalogo_id: filtros.pieza_catalogo_id === '' ? null : filtros.pieza_catalogo_id,
  modelo_id: filtros.modelo_id === '' ? null : filtros.modelo_id,
})

export const fetchEquivalencias = (filtros: FiltrosDeEquivalencias, page: number) =>
  apiPage(`${BASE}${queryString({ ...sinVacios(filtros), page })}`, {
    itemSchema: equivalenciaSchema,
  })

export const fetchOpcionesDeEquivalencias = () =>
  apiRequest(`${BASE}/opciones`, { schema: opcionesSchema })

export interface DatosDeEquivalencia {
  codigo: string
  pieza_catalogo_id: number
  descripcion: string | null
  /** La lista entera: al editar reemplaza a la anterior. */
  modelos: { modelo_id: number; anio_desde: number; anio_hasta: number; nota: string | null }[]
}

/** `uuid` nace en el equipo: reenviar el mismo no la duplica. */
export const crearEquivalencia = (uuid: string, datos: DatosDeEquivalencia) =>
  apiRequest(BASE, { method: 'POST', body: { uuid, ...datos }, schema: equivalenciaSchema })

export const editarEquivalencia = (uuid: string, datos: DatosDeEquivalencia) =>
  apiRequest(una(uuid), { method: 'PUT', body: datos, schema: equivalenciaSchema })

export const eliminarEquivalencia = (uuid: string) =>
  apiRequest(una(uuid), { method: 'DELETE', schema: z.object({ uuid: z.string() }) })

export interface VehiculoDelMostrador {
  pieza_catalogo_id: string
  modelo_id: string
  anio: string
}

/** Las piezas de otros modelos o años que comparten un código con ese vehículo. */
export const fetchEquivalentes = (vehiculo: VehiculoDelMostrador, page: number) =>
  apiPage(`/stock/mostrador/equivalentes${queryString({ ...vehiculo, page })}`, {
    itemSchema: piezaSchema,
  })
