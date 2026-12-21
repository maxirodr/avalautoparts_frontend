import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const areasSchema = z.array(
  z.object({
    uuid: z.string(),
    nombre: z.string(),
    activo: z.boolean(),
    administradores: z.array(
      z.object({ uuid: z.string(), nombre: z.string(), activo: z.boolean() }),
    ),
  }),
)
export type AreaConAdministradores = z.infer<typeof areasSchema>[number]

export const fetchAreas = () => apiRequest('/identidad/areas', { schema: areasSchema })

/** Manda la lista completa de quienes administran el área. */
export const guardarAdministradores = (areaUuid: string, personas: string[]) =>
  apiRequest(`/identidad/areas/${encodeURIComponent(areaUuid)}/administradores`, {
    method: 'PUT',
    body: { personas },
    schema: areasSchema,
  })
