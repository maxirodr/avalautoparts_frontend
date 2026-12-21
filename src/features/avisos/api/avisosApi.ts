import { z } from 'zod'
import {
  apiConditional,
  apiPage,
  apiRequest,
  type ConditionalResult,
} from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const avisoSchema = z.object({
  uuid: z.string(),
  tipo: z.string(),
  titulo: z.string(),
  cuerpo: z.string(),
  sujeto: z.object({ tipo: z.string(), uuid: z.string().nullable() }).nullable(),
  leido: z.boolean(),
  created_at: z.string(),
})
export type Aviso = z.infer<typeof avisoSchema>

const resumenSchema = z.object({ no_leidos: z.number(), ultimos: z.array(avisoSchema) })
export type ResumenDeAvisos = ConditionalResult<z.infer<typeof resumenSchema>>

export const fetchResumenDeAvisos = (
  previous: ResumenDeAvisos | undefined,
  signal: AbortSignal,
): Promise<ResumenDeAvisos> =>
  apiConditional('/avisos/resumen', { schema: resumenSchema, previous, signal })

export const fetchAvisos = (soloSinLeer: boolean, page: number) =>
  apiPage(`/avisos${queryString({ no_leidos: soloSinLeer ? 1 : null, page })}`, {
    itemSchema: avisoSchema,
  })

export const marcarLeido = (uuid: string) =>
  apiRequest(`/avisos/${encodeURIComponent(uuid)}/leido`, { method: 'POST', schema: z.null() })

export const marcarTodosLeidos = () =>
  apiRequest('/avisos/leidos', { method: 'POST', schema: z.object({ marcados: z.number() }) })
