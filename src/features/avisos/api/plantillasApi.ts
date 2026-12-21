import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const plantillaSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  canal: z.enum(['sistema', 'email']),
  asunto: z.string(),
  cuerpo: z.string(),
  activo: z.boolean(),
})
export type Plantilla = z.infer<typeof plantillaSchema>

export const plantillasQueryKey = ['avisos-textos'] as const

export const fetchPlantillas = () =>
  apiRequest('/avisos/plantillas', { schema: z.array(plantillaSchema) })

/** Mismos límites que el servidor. */
export const textoDePlantillaSchema = z.object({
  asunto: z
    .string()
    .trim()
    .min(1, 'Escribí el asunto del correo.')
    .max(160, 'El asunto puede tener hasta 160 letras.'),
  cuerpo: z
    .string()
    .trim()
    .min(1, 'Escribí el texto del aviso.')
    .max(5000, 'El texto puede tener hasta 5000 letras.'),
  activo: z.boolean(),
})
export type TextoDePlantilla = z.infer<typeof textoDePlantillaSchema>

export const guardarPlantilla = (uuid: string, texto: TextoDePlantilla) =>
  apiRequest(`/avisos/plantillas/${encodeURIComponent(uuid)}`, {
    method: 'PUT',
    body: texto,
    schema: plantillaSchema,
  })
