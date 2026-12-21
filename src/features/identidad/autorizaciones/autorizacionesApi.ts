import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'

const personaSchema = z.object({ uuid: z.string(), nombre: z.string() })

const autorizacionSchema = z.object({
  uuid: z.string(),
  /** El nombre de lo que se pide; `null` si ese tipo de pedido ya no existe. */
  accion: z.string().nullable(),
  resumen: z.string(),
  motivo: z.string(),
  /** Sobre qué se decide, para poder ir a verlo. */
  sujeto: z.object({ tipo: z.string(), uuid: z.string() }).nullish(),
  estado: z.enum(['pendiente', 'aprobada', 'rechazada', 'consumida', 'vencida']),
  estado_etiqueta: z.string(),
  solicitada_por: personaSchema,
  solicitada_at: z.string(),
  resuelta_por: personaSchema.nullable(),
  resuelta_at: z.string().nullable(),
  motivo_resolucion: z.string().nullable(),
  puede_resolver: z.boolean(),
})
export type Autorizacion = z.infer<typeof autorizacionSchema>

const tiposSchema = z.array(
  z.object({
    tipo: z.string(),
    accion: z.string(),
    requiere: z.boolean(),
    se_puede_desactivar: z.boolean(),
  }),
)
export type TipoDeAutorizacion = z.infer<typeof tiposSchema>[number]

export type Bandeja = 'pendientes' | 'mias'
export type Respuesta = 'aprobar' | 'rechazar'

/** Mismo límite que el servidor. */
export const MOTIVO_MAX = 500

export const fetchAutorizaciones = (bandeja: Bandeja, pagina: number, signal?: AbortSignal) =>
  apiPage(`/identidad/autorizaciones/${bandeja}?page=${pagina}`, {
    itemSchema: autorizacionSchema,
    ...(signal === undefined ? {} : { signal }),
  })

export const fetchAutorizacion = (uuid: string) =>
  apiRequest(`/identidad/autorizaciones/${encodeURIComponent(uuid)}`, {
    schema: autorizacionSchema,
  })

export const resolverAutorizacion = (uuid: string, respuesta: Respuesta, motivo: string) =>
  apiRequest(`/identidad/autorizaciones/${encodeURIComponent(uuid)}/${respuesta}`, {
    method: 'POST',
    body: motivo === '' ? {} : { motivo },
    schema: autorizacionSchema,
  })

export const fetchTipos = () =>
  apiRequest('/identidad/autorizaciones/tipos', { schema: tiposSchema })

export const configurarTipo = (tipo: string, requiere: boolean) =>
  apiRequest(`/identidad/autorizaciones/tipos/${encodeURIComponent(tipo)}`, {
    method: 'PUT',
    body: { requiere },
    schema: tiposSchema,
  })
