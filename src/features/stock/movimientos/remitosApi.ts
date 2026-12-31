import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { piezaDeDepositoSchema } from '../deposito/depositoApi'

const estadoSchema = z.enum(['armado', 'despachado', 'recibido', 'con_diferencias'])
export type EstadoDeRemito = z.infer<typeof estadoSchema>

const cabecera = {
  uuid: z.string(),
  /** Lo toma recién al despacharlo. */
  numero: z.number().nullable(),
  /** «RI-0001», o «En preparación» mientras no salió. */
  etiqueta: z.string(),
  estado: estadoSchema,
  fecha: z.string(),
  origen: z.string(),
  destino: z.string(),
  piezas: z.number(),
  origen_uuid: z.string().nullable(),
  destino_uuid: z.string().nullable(),
  despachado_at: z.string().nullable(),
  recibido_at: z.string().nullable(),
}
const cabeceraSchema = z.object(cabecera)
export type RemitoEnLista = z.infer<typeof cabeceraSchema>

const lineaSchema = z.object({
  pieza_uuid: z.string(),
  nombre: z.string(),
  rp: z.number().nullable(),
  vehiculo: z.string().nullable(),
  identificacion: z.string(),
  con_documentacion: z.boolean(),
  estado_conservacion: z.string().nullable(),
  /** De dónde salió: «Ruta · Estante 7». */
  origen_texto: z.string(),
  /** `null` mientras en destino no dijeron si llegó. */
  recibida: z.boolean().nullable(),
  diferencia_motivo: z.string().nullable(),
})
export type LineaDeRemito = z.infer<typeof lineaSchema>

const remitoSchema = z.object({
  ...cabecera,
  despacha: z.string().nullable(),
  recibe: z.string().nullable(),
  lineas: z.array(lineaSchema),
})
export type Remito = z.infer<typeof remitoSchema>

const opcionesSchema = z.object({
  ubicaciones: z.array(z.object({ uuid: z.string(), nombre: z.string() })),
})

export type Sentido = 'salen' | 'llegan'
export interface FiltroDeRemitos {
  ubicacion: string
  direccion: Sentido
}

const enc = encodeURIComponent
const BASE = '/stock/remitos'

/** Sin filtro, todos; con él, los que salen de ese lugar o los que le llegan. */
export const fetchRemitos = (filtro: FiltroDeRemitos | null, page: number) =>
  apiPage(`${BASE}${queryString({ ...filtro, page })}`, { itemSchema: cabeceraSchema })

export const fetchOpcionesDeRemito = () =>
  apiRequest(`${BASE}/opciones`, { schema: opcionesSchema })

export const fetchRemito = (uuid: string) =>
  apiRequest(`${BASE}/${enc(uuid)}`, { schema: remitoSchema })

/** Lo que está en ese lugar y se puede mandar (hasta 100): con más, se busca por el RP. */
export const fetchPiezasParaMover = (origen: string, rp: number | null) =>
  apiRequest(`${BASE}/piezas-para-mover${queryString({ origen, rp })}`, {
    schema: z.array(piezaDeDepositoSchema),
  })

export interface NuevoRemito {
  uuid: string
  origen: string
  destino: string
  piezas: readonly string[]
}

export const armarRemito = (remito: NuevoRemito) =>
  apiRequest(BASE, { method: 'POST', body: remito, schema: remitoSchema })

/** La lista entera de piezas: lo que no va en ella sale del remito. */
export const cambiarPiezasDelRemito = (uuid: string, piezas: readonly string[]) =>
  apiRequest(`${BASE}/${enc(uuid)}/piezas`, {
    method: 'PUT',
    body: { piezas },
    schema: remitoSchema,
  })

export const descartarRemito = (uuid: string) =>
  apiRequest(`${BASE}/${enc(uuid)}`, { method: 'DELETE', schema: z.object({ uuid: z.string() }) })

export const despacharRemito = (uuid: string) =>
  apiRequest(`${BASE}/${enc(uuid)}/despacho`, { method: 'POST', schema: remitoSchema })

export interface LineaRecibida {
  pieza: string
  llego: boolean
  motivo?: string
}

/** Todas las piezas del remito, cada una con si llegó o no. */
export const recibirRemito = (uuid: string, lineas: readonly LineaRecibida[]) =>
  apiRequest(`${BASE}/${enc(uuid)}/recepcion`, {
    method: 'POST',
    body: { lineas },
    schema: remitoSchema,
  })

export const CLAVE_REMITOS = ['stock', 'remitos'] as const
export const claveDelRemito = (uuid: string) => [...CLAVE_REMITOS, 'uno', uuid] as const
