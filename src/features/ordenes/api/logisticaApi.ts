import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { personaSchema } from './comun'

const parteSchema = z.enum(['chasis', 'cabina'])

/** Un pedido a las grúas abierto sobre ese vehículo (o esa parte), con su estado y quién lo lleva. */
const pedidoSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  estado_etiqueta: z.string(),
  area: z.string(),
  area_etiqueta: z.string(),
  responsable: personaSchema.nullable(),
  pedido_at: z.string(),
  tomado_at: z.string().nullable(),
})
export type PedidoDelVehiculo = z.infer<typeof pedidoSchema>

/** El vehículo entero o una parte del partido: cada una tiene su lugar, sus pedidos y su decisión. */
const unidadSchema = z.object({
  parte: parteSchema.nullable(),
  estructura_uuid: z.string().nullable(),
  donde_esta: z.string().nullable(),
  se_desarma_el_interior_ahi: z.boolean(),
  pedidos_a_las_gruas: z.array(pedidoSchema),
  /** El último envío al desarme de interior, esté como esté. */
  envio_a_desarme: z
    .object({
      uuid: z.string(),
      estado: z.string(),
      estado_etiqueta: z.string(),
      mandado_por: personaSchema.nullable(),
      mandado_at: z.string(),
      nota: z.string().nullable(),
    })
    .nullable(),
  /** Si ya se decidió compactarlo, cómo está esa marca. */
  compactacion: z.enum(['esperando_autorizacion', 'marcada', 'retirada']).nullable(),
  se_puede_mandar_a_desarmar: z.boolean(),
})
export type UnidadEnLogistica = z.infer<typeof unidadSchema>

/** Lo que Órdenes suma a cada vehículo de la pantalla de logística. */
const vehiculoSchema = z.object({
  caso_uuid: z.string(),
  rp: z.number().nullable(),
  partido: z.boolean(),
  /** Null: todavía no tiene piezas cargadas. */
  desarme: z
    .object({
      cargadas: z.number(),
      le_quedan: z.number(),
      ya_salieron: z.number(),
      porcentaje: z.number(),
    })
    .nullable(),
  ordenes_abiertas: z.number(),
  unidades: z.array(unidadSchema),
})
export type VehiculoEnLogistica = z.infer<typeof vehiculoSchema>

const BASE = '/ordenes/logistica/vehiculos'
export const CLAVE_LOGISTICA_DE_ORDENES = ['ordenes', 'logistica'] as const

/** De los vehículos que están a la vista (hasta 50 por pedido). */
export const fetchLogisticaDeVehiculos = (casos: readonly string[]) =>
  apiRequest(`${BASE}?${casos.map((caso) => `casos[]=${encodeURIComponent(caso)}`).join('&')}`, {
    schema: z.array(vehiculoSchema),
  })

/** Lo manda al desarme de interior; si no está donde se hace, el servidor pide solo la grúa. */
export const mandarADesarmar = (
  caso: string,
  envio: { estructura: string | null; nota: string | null },
) =>
  apiRequest(`${BASE}/${encodeURIComponent(caso)}/desarme-interior`, {
    method: 'POST',
    body: envio,
    schema: vehiculoSchema,
  })
