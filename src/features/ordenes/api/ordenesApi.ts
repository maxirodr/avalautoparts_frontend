import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { consultaSchema } from './consultasApi'
import {
  fotoSchema,
  parteSchema,
  personaSchema,
  piezaPedida,
  sumarFoto,
  vehiculoSchema,
} from './comun'

const estadoSchema = z.enum([
  'esperando_autorizacion',
  'pedida',
  'esperando_auto',
  'en_desarme',
  'lista',
  'rechazada',
])
export type EstadoDeOrden = z.infer<typeof estadoSchema>

const motivoSchema = z.enum(['rota', 'no_era', 'no_esta', 'otro'])
export type MotivoDeRechazo = z.infer<typeof motivoSchema>

const rechazoSchema = z.object({
  motivo: motivoSchema,
  motivo_etiqueta: z.string(),
  comentario: z.string().nullable(),
  foto: fotoSchema.nullable(),
  corrige_stock: z.boolean(),
  /** Qué pasó con la corrección del stock; null si el rechazo no lo corrige. */
  ajuste: z.enum(['pendiente', 'aplicado', 'no_aprobado']).nullable(),
  ajuste_etiqueta: z.string().nullable(),
  autorizacion_uuid: z.string().nullable(),
})

/** El pedido a las grúas del que depende la orden que espera el auto. */
const movimientoDeLaOrdenSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  estado_etiqueta: z.string(),
  responsable: personaSchema.nullable(),
  pedido_at: z.string(),
  tomado_at: z.string().nullable(),
})

/** Un pedido de autorización que espera sobre la orden: qué se pidió y con qué uuid se abre. */
const autorizacionPendienteSchema = z.object({
  tipo: z.string(),
  accion: z.string(),
  uuid: z.string(),
})
export type AutorizacionPendiente = z.infer<typeof autorizacionPendienteSchema>

export const ordenSchema = z.object({
  uuid: z.string(),
  estado: estadoSchema,
  /** La palabra del cliente para ese estado. */
  estado_etiqueta: z.string(),
  abierta: z.boolean(),
  /** Ya esperó más de lo que el cliente configuró. */
  demorada: z.boolean(),
  area: z.enum(['exterior', 'interior']),
  area_etiqueta: z.string(),
  cliente_esperando: z.boolean(),
  pieza: z.object(piezaPedida),
  /** Con el vehículo partido, `donde_esta` es el lugar de esa parte. */
  vehiculo: vehiculoSchema.nullable(),
  parte: parteSchema,
  ubicacion: z.string().nullable(),
  sucursal_retiro: z.string().nullable(),
  vendedor: personaSchema.nullable(),
  cliente_nombre: z.string().nullable(),
  dirigida_a: personaSchema.nullable(),
  asignada_a: personaSchema.nullable(),
  nota: z.string().nullable(),
  consulta_uuid: z.string().nullable(),
  esperando_autorizacion: z.boolean(),
  /** Se pidió con el aviso de stock existente a la vista. */
  aviso_stock_omitido: z.boolean(),
  autorizaciones_pendientes: z.array(autorizacionPendienteSchema),
  movimiento: movimientoDeLaOrdenSchema.nullable(),
  pedida_at: z.string(),
  en_desarme_at: z.string().nullable(),
  lista_at: z.string().nullable(),
  llego_a_sucursal_at: z.string().nullable(),
  rechazada_at: z.string().nullable(),
  rechazo: rechazoSchema.nullable(),
})
export type Orden = z.infer<typeof ordenSchema>

const trabajoSchema = z.object({
  consultas: z.array(consultaSchema),
  ordenes: z.array(ordenSchema),
  en_curso: z.array(ordenSchema),
  cliente_esperando: z.number(),
  terminadas_hoy: z.number(),
})
export type TrabajoDelDia = z.infer<typeof trabajoSchema>

const BASE = '/ordenes'
export const CLAVE_ORDENES = ['ordenes', 'ordenes'] as const
export const CLAVE_TRABAJO = ['ordenes', 'trabajo'] as const
export const claveDeOrden = (uuid: string) => [...CLAVE_ORDENES, 'una', uuid] as const
const una = (uuid: string, accion: string) => `${BASE}/${encodeURIComponent(uuid)}/${accion}`

export const fetchOrden = (uuid: string) =>
  apiRequest(`${BASE}/${encodeURIComponent(uuid)}`, { schema: ordenSchema })

export const fetchTrabajoDelDia = () =>
  apiRequest(`${BASE}/trabajo-del-dia`, { schema: trabajoSchema })

export interface CualesOrdenes {
  estado: 'abiertas' | 'cerradas'
  demoradas: boolean
  page: number
}

export const fetchOrdenes = ({ estado, demoradas, page }: CualesOrdenes) =>
  apiPage(`${BASE}${queryString({ estado, demoradas: demoradas ? 1 : null, page })}`, {
    itemSchema: ordenSchema,
  })

export const tomarOrden = (uuid: string) =>
  apiRequest(una(uuid, 'tomar'), { method: 'POST', schema: ordenSchema })

export const marcarLista = (uuid: string) =>
  apiRequest(una(uuid, 'lista'), { method: 'POST', schema: ordenSchema })

export interface Rechazo {
  motivo: MotivoDeRechazo
  comentario: string
  foto: File | null
}

export async function rechazarOrden(uuid: string, { motivo, comentario, foto }: Rechazo) {
  const datos = new FormData()
  datos.set('motivo', motivo)
  if (comentario !== '') datos.set('comentario', comentario)
  await sumarFoto(datos, foto)
  return apiRequest(una(uuid, 'rechazar'), { method: 'POST', body: datos, schema: ordenSchema })
}

export const fetchPersonasQueDesarman = () =>
  apiRequest(`${BASE}/personas-que-desarman`, { schema: z.array(personaSchema) })

/** `null`: la orden vuelve al equipo. */
export const reasignarOrden = (uuid: string, persona: string | null) =>
  apiRequest(una(uuid, 'reasignar'), {
    method: 'POST',
    body: { persona_uuid: persona },
    schema: ordenSchema,
  })
