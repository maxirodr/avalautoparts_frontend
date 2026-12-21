import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const miCorreoSchema = z.object({ recibir_email: z.boolean() })

export const fetchMiCorreo = () => apiRequest('/avisos/mi-correo', { schema: miCorreoSchema })

export const guardarMiCorreo = (recibir_email: boolean) =>
  apiRequest('/avisos/mi-correo', {
    method: 'PUT',
    body: { recibir_email },
    schema: miCorreoSchema,
  })

const preferenciaSchema = miCorreoSchema.extend({
  uuid: z.string(),
  nombre: z.string(),
  usuario: z.string(),
  email: z.string().nullable(),
})
export type PreferenciaDeCorreo = z.infer<typeof preferenciaSchema>

export const fetchPreferencias = (page: number) =>
  apiPage(`/avisos/preferencias${queryString({ page })}`, { itemSchema: preferenciaSchema })

export const guardarPreferencia = ({ uuid, recibir_email }: { uuid: string } & MiCorreo) =>
  apiRequest(`/avisos/preferencias/${encodeURIComponent(uuid)}`, {
    method: 'PUT',
    body: { recibir_email },
    schema: miCorreoSchema.extend({ uuid: z.string() }),
  })

type MiCorreo = z.infer<typeof miCorreoSchema>
