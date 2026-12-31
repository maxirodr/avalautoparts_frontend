import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { personaSchema, vehiculoSchema } from './comun'
import { ordenSchema } from './ordenesApi'

const piezaParaPedirSchema = z.object({
  uuid: z.string(),
  catalogo_uuid: z.string().nullable(),
  codigo: z.string().nullable(),
  descripcion: z.string().nullable(),
  condicion_entrega: z.string().nullable(),
  area: z.enum(['exterior', 'interior']),
  area_etiqueta: z.string(),
  /** Donde está hoy el vehículo se hace ese desarme; si no, la orden espera el auto. */
  se_desarma_ahi: z.boolean(),
  a_confirmar: z.boolean(),
  con_documentacion: z.boolean(),
  /** El trámite no está finalizado: el pedido espera la autorización del supervisor. */
  necesita_autorizacion: z.boolean(),
  ya_pedida: z.boolean(),
  /** Si hoy no se puede pedir, el servidor dice por qué (ya tiene una orden, espera un ajuste de stock). */
  pedible: z.boolean().default(true),
  motivo_no_pedible: z.string().nullable().default(null),
})
export type PiezaParaPedir = z.infer<typeof piezaParaPedirSchema>

const lugarSchema = z.object({ uuid: z.string(), nombre: z.string() })

const opcionesSchema = z.object({
  vehiculo: vehiculoSchema.omit({ donde_esta: true }),
  donde_esta: z.string().nullable(),
  ubicacion: z.string().nullable(),
  /** Por qué ese vehículo no se puede desarmar, en palabras del servidor. */
  bloqueo: z.string().nullable(),
  piezas: z.array(piezaParaPedirSchema),
  cliente_esperando: z.object({ usadas: z.number(), limite: z.number() }),
  sucursales_retiro: z.array(lugarSchema),
  sucursal_retiro_uuid: z.string().nullable(),
  personas: z.array(personaSchema),
})
export type OpcionesDelPedido = z.infer<typeof opcionesSchema>

export const claveDeOpciones = (caso: string) => ['ordenes', 'pedido', caso] as const

export const fetchOpcionesDelPedido = (caso: string) =>
  apiRequest(`/ordenes/pedido/opciones${queryString({ caso_uuid: caso })}`, {
    schema: opcionesSchema,
  })

export interface NuevoPedido {
  /** Nace en el equipo: reenviar el mismo devuelve la misma orden. */
  uuid: string
  pieza_uuid: string
  cliente_esperando: boolean
  nota: string | null
  cliente_nombre: string | null
  sucursal_retiro_uuid: string | null
  dirigida_a_uuid: string | null
  consulta_uuid: string | null
  motivo_excepcion: string | null
}

export const pedirDesarme = (pedido: NuevoPedido) =>
  apiRequest('/ordenes', { method: 'POST', body: pedido, schema: ordenSchema })
