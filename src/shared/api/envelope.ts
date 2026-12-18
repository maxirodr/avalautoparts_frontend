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

/** Sobre de error del backend: `{ message, errors }` (formato de Laravel). */
export const errorEnvelopeSchema = z.object({
  message: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
})

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>
