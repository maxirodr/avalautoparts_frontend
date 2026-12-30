import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const candidataSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  estanteria: z.string().nullable(),
  disponible: z.boolean(),
})
export type Candidata = z.infer<typeof candidataSchema>

const ventaPendienteSchema = z.object({
  uuid: z.string(),
  pieza: z.string(),
  rp: z.number().nullable(),
  oblea: z.string().nullable(),
  estado: z.string(),
  motivo: z.string().nullable(),
  motivo_texto: z.string().nullable(),
  desde: z.string().nullable(),
  candidatas: z.array(candidataSchema),
})
export type VentaPendiente = z.infer<typeof ventaPendienteSchema>

export const fetchVentasPendientes = (page: number) =>
  apiPage(`/importacion/ventas-pendientes${queryString({ page })}`, {
    itemSchema: ventaPendienteSchema,
  })

/** Con la pieza elegida se descuenta esa; sin pieza, la venta se descarta. */
export const resolverVenta = (uuid: string, pieza: string | null) =>
  apiRequest(`/importacion/ventas-pendientes/${encodeURIComponent(uuid)}/resolver`, {
    method: 'POST',
    body: pieza === null ? { descartar: true } : { pieza },
    schema: ventaPendienteSchema,
  })

const numeracionSchema = z.object({ mayor_cargado: z.number().nullable(), siguiente: z.number() })
export type NumeracionDelRp = z.infer<typeof numeracionSchema>

export const fetchNumeracion = (signal?: AbortSignal) =>
  apiRequest('/importacion/rp', { schema: numeracionSchema, signal })

export const continuarRp = (siguiente: number) =>
  apiRequest('/importacion/rp', { method: 'PUT', body: { siguiente }, schema: numeracionSchema })
