import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { parteSchema, personaSchema, vehiculoSchema } from './comun'

const estadoSchema = z.enum(['pendiente', 'tomado', 'cumplido', 'cancelado'])
export type EstadoDeMovimiento = z.infer<typeof estadoSchema>

/** Un pedido a las grúas: traer el vehículo al área de desarme para que salgan sus órdenes. */
const movimientoSchema = z.object({
  uuid: z.string(),
  estado: estadoSchema,
  estado_etiqueta: z.string(),
  abierto: z.boolean(),
  vehiculo: vehiculoSchema.nullable(),
  /** Del vehículo partido, qué parte hay que mover. Null: el vehículo entero. */
  parte: parteSchema,
  /** Lo pidió quien organiza los movimientos, para terminar de desarmarlo en el interior. */
  mandado_a_desarmar: z.boolean(),
  /** De dónde hay que sacarlo. */
  origen: z.string().nullable(),
  destino: z.object({
    area: z.string(),
    area_etiqueta: z.string(),
    ubicaciones: z.array(z.object({ uuid: z.string(), nombre: z.string() })),
    llego_a: z.string().nullable(),
  }),
  ordenes_esperando: z.number(),
  cliente_esperando: z.boolean(),
  responsable: personaSchema.nullable(),
  pedido_at: z.string(),
  tomado_at: z.string().nullable(),
  cerrado_at: z.string().nullable(),
  es_mio: z.boolean(),
  se_puede_tomar: z.boolean(),
})
export type Movimiento = z.infer<typeof movimientoSchema>

export type CualesMovimientos = 'abiertos' | 'cerrados'

const BASE = '/ordenes/movimientos'
export const CLAVE_MOVIMIENTOS = ['ordenes', 'movimientos'] as const

export const fetchMovimientos = (estado: CualesMovimientos, page: number) =>
  apiPage(`${BASE}${queryString({ estado, page })}`, { itemSchema: movimientoSchema })

/** «Lo tomo»: el pedido pasa a tener responsable. */
export const tomarMovimiento = (uuid: string) =>
  apiRequest(`${BASE}/${encodeURIComponent(uuid)}/tomar`, {
    method: 'POST',
    schema: movimientoSchema,
  })
