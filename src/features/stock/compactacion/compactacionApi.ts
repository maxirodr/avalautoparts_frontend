import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { piezaDeDepositoSchema } from '../deposito/depositoApi'

const estadoSchema = z.enum(['esperando_autorizacion', 'marcada', 'retirada', 'no_autorizada'])
export type EstadoDeCompactacion = z.infer<typeof estadoSchema>

const parteSchema = z.enum(['chasis', 'cabina'])
export type ParteACompactar = z.infer<typeof parteSchema>

/** Desde dónde se decide: la lista de candidatos, el patio o la pantalla de logística. */
export type DesdeDonde = 'lista' | 'patio' | 'logistica'

/** La marca de un vehículo (o de una parte): marcado sigue ocupando su lugar hasta que se lo llevan. */
const compactacionSchema = z.object({
  uuid: z.string(),
  estado: estadoSchema,
  via: z.enum(['lista', 'patio', 'logistica']),
  motivo: z.string().nullable(),
  autorizacion_uuid: z.string().nullable(),
  motivo_no_autorizada: z.string().nullable(),
  marcada_at: z.string().nullable(),
  retirado_at: z.string().nullable(),
  ocupa_su_lugar: z.boolean(),
})
export type Compactacion = z.infer<typeof compactacionSchema>

/** Un vehículo entero, o una parte del partido, con sus cuentas y lo que el servidor controla antes de marcarlo. */
const unidadSchema = z.object({
  caso_uuid: z.string().nullable(),
  rp: z.number().nullable(),
  dominio: z.string().nullable(),
  vehiculo: z.string().nullable(),
  parte: parteSchema.nullable(),
  estructura_uuid: z.string().nullable(),
  donde_esta: z.string().nullable(),
  piezas: z.object({
    cargadas: z.number(),
    pedidas: z.number(),
    vendidas: z.number(),
    en_deposito: z.number(),
    en_el_vehiculo: z.number(),
    faltantes: z.number(),
  }),
  controles: z.object({
    dado_de_baja: z.boolean(),
    tramite_finalizado: z.boolean(),
    piezas_comprometidas: z.number(),
    ordenes_abiertas: z.number(),
    /** Lo que tiene que autorizar un superior, en palabras del servidor. */
    pendientes: z.array(z.string()),
    pide_autorizacion: z.boolean(),
    pide_confirmacion_y_motivo: z.boolean(),
  }),
  compactacion: compactacionSchema.nullable(),
})
export type Unidad = z.infer<typeof unidadSchema>

const piezaPuestaSchema = piezaDeDepositoSchema.extend({
  estado_comercial: z.enum(['disponible', 'comprometida', 'reservada', 'vendida']),
  con_orden_abierta: z.boolean(),
})
export type PiezaPuesta = z.infer<typeof piezaPuestaSchema>

const unidadConDetalleSchema = unidadSchema.extend({ sigue_puesto: z.array(piezaPuestaSchema) })
export type UnidadConDetalle = z.infer<typeof unidadConDetalleSchema>

/** El detalle antes de marcar: una unidad si está entero; partido, una por parte. */
const detalleSchema = z.object({
  dado_de_baja: z.boolean(),
  partido: z.boolean(),
  a_compactar: z.array(unidadConDetalleSchema),
  faltantes: z.array(piezaDeDepositoSchema),
  en_deposito: z.array(piezaDeDepositoSchema),
})
export type DetalleDeCompactacion = z.infer<typeof detalleSchema>

const BASE = '/stock/compactaciones'
const enc = encodeURIComponent
export const CLAVE_COMPACTACION = ['stock', 'compactacion'] as const
export const claveDelDetalle = (caso: string) => [...CLAVE_COMPACTACION, 'vehiculo', caso] as const

export const fetchCandidatos = (page: number) =>
  apiPage(`${BASE}/candidatos${queryString({ page })}`, { itemSchema: unidadSchema })

export const fetchCompactaciones = (estado: EstadoDeCompactacion, page: number) =>
  apiPage(`${BASE}${queryString({ estado, page })}`, { itemSchema: unidadSchema })

export const fetchDetalle = (caso: string) =>
  apiRequest(`${BASE}/vehiculos/${enc(caso)}`, { schema: detalleSchema })

export interface Marca {
  desde: DesdeDonde
  /** La parte, si el vehículo está partido. */
  estructura: string | null
  /** El «sí, estoy seguro» de la persona. */
  confirmada: boolean
  motivo: string | null
}

/** Marca «listo para compactar». Con algo pendiente, queda esperando a un superior: lo decide el servidor. */
export const marcarParaCompactar = (caso: string, marca: Marca) =>
  apiRequest(`${BASE}/vehiculos/${enc(caso)}`, {
    method: 'POST',
    body: marca,
    schema: compactacionSchema,
  })

/** Se lo llevaron: es lo único que deja libre el lugar. */
export const registrarRetiro = (compactacion: string) =>
  apiRequest(`${BASE}/${enc(compactacion)}/retiro`, {
    method: 'POST',
    schema: compactacionSchema.extend({ lugar_liberado: z.string().nullable() }),
  })
