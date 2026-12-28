import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const franjaSchema = z.object({
  /** 1 = lunes … 7 = domingo. */
  dias: z.array(z.number()),
  desde: z.string(),
  hasta: z.string(),
})
export type Franja = z.infer<typeof franjaSchema>

const personaSchema = z.object({ uuid: z.string(), nombre: z.string() })

const horariosSchema = z.object({
  roles: z.array(
    z.object({
      uuid: z.string(),
      nombre: z.string(),
      activo: z.boolean(),
      /** `null` = cualquier horario. */
      franjas: z.array(franjaSchema).nullable(),
      resumen: z.string(),
    }),
  ),
  personas: z.array(personaSchema),
})
export type Horarios = z.infer<typeof horariosSchema>
export type HorarioDeRol = Horarios['roles'][number]

export const fetchHorarios = () => apiRequest('/identidad/franjas', { schema: horariosSchema })

export interface GuardarHorario {
  rolUuid: string
  franjas: Franja[] | null
  /** Ya contestó que sí a lo que preguntó el servidor. */
  confirmado: boolean
}

export const guardarHorario = ({ rolUuid, franjas, confirmado }: GuardarHorario) =>
  apiRequest(`/identidad/roles/${encodeURIComponent(rolUuid)}/franja`, {
    method: 'PUT',
    body: confirmado ? { franjas, confirmado } : { franjas },
    schema: horariosSchema,
  })
