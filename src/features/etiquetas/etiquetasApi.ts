import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

/** La palabra con que se muestra un estado; el estado interno no cambia (§6.3, §8). */
const etiquetaSchema = z.object({
  id: z.number(),
  /** El circuito, con su nombre legible (por ejemplo «Casos»); null si ningún módulo lo declara. */
  circuito: z
    .string()
    .nullable()
    .transform((circuito) => circuito ?? 'Otros estados'),
  /** El nombre original del estado, legible: a qué estado corresponde la palabra. */
  estado: z.string().nullable(),
  etiqueta: z.string(),
  color: z.string().nullable(),
  orden: z.number(),
})
export type EtiquetaDeEstado = z.infer<typeof etiquetaSchema>

export const etiquetasKey = ['etiquetas-estado'] as const

export const fetchEtiquetas = () =>
  apiRequest('/etiquetas-estado', { schema: z.array(etiquetaSchema) })

export const guardarEtiqueta = ({ id, etiqueta, color }: EtiquetaDeEstado) =>
  apiRequest(`/etiquetas-estado/${String(id)}`, {
    method: 'PUT',
    body: { etiqueta, color },
    schema: etiquetaSchema,
  })
