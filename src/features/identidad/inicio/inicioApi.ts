import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const accesoSchema = z.object({ clave: z.string(), nombre: z.string() })

const inicioSchema = z.object({
  /** Dónde abre el sistema a esta persona; `null` si ningún módulo lo definió todavía. */
  abre: accesoSchema.nullable(),
  accesos: z.array(accesoSchema),
  numeros: z.array(
    z.object({
      clave: z.string(),
      nombre: z.string(),
      valor: z.number(),
      /** La clave de la pantalla que lo muestra. */
      acceso: z.string().nullable(),
    }),
  ),
})
export type Inicio = z.infer<typeof inicioSchema>

export const inicioQueryKey = ['identidad', 'inicio'] as const

export const inicioQueryOptions = queryOptions({
  queryKey: inicioQueryKey,
  queryFn: async () => (await apiRequest('/identidad/inicio', { schema: inicioSchema })).data,
})
