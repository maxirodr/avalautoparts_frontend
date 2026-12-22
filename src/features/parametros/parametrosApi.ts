import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const comun = {
  clave: z.string(),
  modulo: z.string(),
  descripcion: z.string(),
  /** Qué deja de hacer el sistema mientras nadie lo cargue. */
  mientras_sin_definir: z.string().nullable(),
  vigente_desde: z.string(),
}
const numerico = z.enum(['dinero', 'dias', 'dias_habiles', 'entero', 'porcentaje'])
const parametroSchema = z.discriminatedUnion('tipo', [
  z.object({ ...comun, tipo: numerico, valor: z.number().nullable() }),
  z.object({ ...comun, tipo: z.literal('booleano'), valor: z.boolean().nullable() }),
  z.object({ ...comun, tipo: z.literal('hora'), valor: z.string().nullable() }),
  z.object({
    ...comun,
    tipo: z.literal('lista'),
    valor: z.array(z.union([z.string(), z.number()])).nullable(),
  }),
])
export type Parametro = z.infer<typeof parametroSchema>
export type ValorDeParametro = NonNullable<Parametro['valor']>

export const fetchParametros = () => apiRequest('/parametros', { schema: z.array(parametroSchema) })

export interface CambioDeParametro {
  valor: ValorDeParametro
  motivo: string | null
}
export const guardarParametro = (clave: string, body: CambioDeParametro) =>
  apiRequest(`/parametros/${encodeURIComponent(clave)}`, {
    method: 'PUT',
    body,
    schema: parametroSchema,
  })
