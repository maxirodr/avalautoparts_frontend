import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { parteSchema, personaSchema, vehiculoSchema } from './comun'
import { ordenSchema } from './ordenesApi'

/** Una pieza igual o equivalente que ya está en un depósito. */
const piezaEnDepositoSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  oblea: z.string().nullable(),
  vehiculo: z.object({
    marca: z.string().nullable(),
    modelo: z.string().nullable(),
    version: z.string().nullable(),
    anio: z.number().nullable(),
  }),
  /** Dónde está, en palabras. */
  donde: z.string(),
  /** True: es de otro modelo o año y sirve por un código de equivalencia. */
  equivalente: z.boolean(),
  codigo_equivalencia: z.string().nullable(),
})
export type PiezaEnDeposito = z.infer<typeof piezaEnDepositoSchema>

const stockExistenteSchema = z.object({
  cantidad: z.number(),
  /** Hasta cinco. */
  piezas: z.array(piezaEnDepositoSchema),
})
export type StockExistente = z.infer<typeof stockExistenteSchema>

const piezaParaPedirSchema = z.object({
  uuid: z.string(),
  catalogo_uuid: z.string().nullable(),
  codigo: z.string().nullable(),
  descripcion: z.string().nullable(),
  condicion_entrega: z.string().nullable(),
  area: z.enum(['exterior', 'interior']),
  area_etiqueta: z.string(),
  /** Con el vehículo partido, la parte que la tiene puesta y dónde está esa parte. */
  parte: parteSchema,
  donde_esta: z.string().nullable(),
  /** Donde está hoy el vehículo se hace ese desarme; si no, la orden espera el auto. */
  se_desarma_ahi: z.boolean(),
  a_confirmar: z.boolean(),
  con_documentacion: z.boolean(),
  /** El trámite no está finalizado: el pedido espera la autorización del supervisor. */
  necesita_autorizacion: z.boolean(),
  ya_pedida: z.boolean(),
  /** El rechazo de una orden la dejó esperando la aprobación de un superior. */
  ajuste_pendiente: z.boolean(),
  /** Si hoy no se puede pedir, el servidor dice por qué (ya tiene una orden, espera un ajuste de stock). */
  pedible: z.boolean(),
  motivo_no_pedible: z.string().nullable(),
  /** Ya hay una igual o equivalente en un depósito: avisa, no bloquea. */
  stock_existente: stockExistenteSchema.nullable(),
})
export type PiezaParaPedir = z.infer<typeof piezaParaPedirSchema>

const lugarSchema = z.object({ uuid: z.string(), nombre: z.string() })

const opcionesSchema = z.object({
  vehiculo: vehiculoSchema.omit({ donde_esta: true }),
  donde_esta: z.string().nullable(),
  ubicacion: z.string().nullable(),
  /** Por qué ese vehículo no se puede desarmar, en palabras del servidor. */
  bloqueo: z.string().nullable(),
  /** Qué puede hacer esta persona con las piezas de la lista. */
  puede: z.object({ consultar: z.boolean(), pedir: z.boolean() }),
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
  /** Pedirla aunque ya haya una igual o equivalente en el depósito. */
  seguir_igual: boolean
}

export const pedirDesarme = (pedido: NuevoPedido) =>
  apiRequest('/ordenes', { method: 'POST', body: pedido, schema: ordenSchema })
