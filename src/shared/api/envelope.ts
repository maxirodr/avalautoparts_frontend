import { z } from 'zod'

/** Sobre de éxito del backend: `{ data, message }`. */
export function successEnvelopeSchema<TData>(dataSchema: z.ZodType<TData>) {
  return z.object({
    data: dataSchema,
    message: z.string().nullish(),
  })
}

export interface ApiSuccess<TData> {
  data: TData
  message: string | null
}

/**
 * Sobre de error del backend: `{ message, errors }`. `errors` trae listas de mensajes por campo
 * (validación), `regla` (regla de negocio) o `conflicto` + `version` (409): lo lee `httpClient`.
 */
export const errorEnvelopeSchema = z.object({
  message: z.string().nullish(),
  // El backend manda `errors: null` cuando no hay detalle: sin esto se perdía su mensaje.
  errors: z.record(z.string(), z.unknown()).nullish(),
})

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>

/** Sobre de un listado paginado: `{ data: [...], meta }`. */
export function paginatedEnvelopeSchema<TItem>(itemSchema: z.ZodType<TItem>) {
  return z.object({
    data: z.array(itemSchema),
    meta: z.object({ current_page: z.number(), last_page: z.number(), total: z.number() }),
  })
}

export interface ApiPage<TItem> {
  items: TItem[]
  page: number
  lastPage: number
  total: number
}
